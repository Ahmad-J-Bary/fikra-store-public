/** Capture the purchase invoice document into a real PDF file. */

import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";
import {
  DOC_W,
  MARGIN_BOTTOM,
  MARGIN_TOP,
  MM_W,
  PAGE_H,
  PX_MM,
  SCALE,
  settleImages,
  wait,
} from "./shared";

async function captureInvoice(element: HTMLElement): Promise<jsPDF> {
  await document.fonts.ready;
  await settleImages(element);
  await wait(40);

  const canvas = await html2canvas(element, {
    scale: SCALE,
    backgroundColor: "#ffffff",
    useCORS: true,
    logging: false,
    imageTimeout: 12000,
  });

  const width = element.getBoundingClientRect().width || DOC_W;
  const usableCss = (PAGE_H - MARGIN_TOP - MARGIN_BOTTOM) / PX_MM;
  const pxPerCss = canvas.width / width;
  const elementBox = element.getBoundingClientRect();
  const rows = Array.from(element.querySelectorAll<HTMLElement>("[data-order-row]")).map((row) => {
    const box = row.getBoundingClientRect();
    return { top: box.top - elementBox.top, bottom: box.bottom - elementBox.top };
  });
  const docCssHeight = canvas.height / pxPerCss;

  const slices: { start: number; end: number }[] = [];
  let start = 0;
  while (start < docCssHeight - 0.5 && slices.length < 60) {
    let end = Math.min(start + usableCss, docCssHeight);
    if (end < docCssHeight) {
      const crossing = rows.find((row) => row.top > start + 1 && row.bottom > end);
      if (crossing && crossing.top - start > usableCss * 0.35) {
        end = crossing.top;
      }
    }
    slices.push({ start, end });
    start = end;
  }
  if (slices.length === 0) slices.push({ start: 0, end: docCssHeight });

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  for (let index = 0; index < slices.length; index += 1) {
    const slice = slices[index]!;
    const y = Math.max(0, Math.floor(slice.start * pxPerCss));
    const h = Math.max(
      1,
      Math.min(canvas.height - y, Math.ceil((slice.end - slice.start) * pxPerCss)),
    );
    const part = document.createElement("canvas");
    part.width = canvas.width;
    part.height = h;
    const ctx = part.getContext("2d");
    if (!ctx) continue;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, part.width, part.height);
    ctx.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);

    if (index > 0) doc.addPage("a4", "portrait");
    const drawH = (h * MM_W) / canvas.width;
    doc.addImage(
      part.toDataURL("image/jpeg", 0.94),
      "JPEG",
      12,
      MARGIN_TOP,
      MM_W,
      drawH,
      undefined,
      "FAST",
    );
  }
  return doc;
}

function findInvoice(orderNo?: string): HTMLElement | null {
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>("[data-purchase-invoice]"),
  ).filter((node) => !node.closest("[data-invoice-fit]"));
  if (orderNo) {
    const visible = nodes.find(
      (node) => node.dataset["orderNo"] === orderNo && node.getClientRects().length > 0,
    );
    if (visible) return visible;
    const match = nodes.find((node) => node.dataset["orderNo"] === orderNo);
    if (match) return match;
  }
  return nodes.find((node) => node.getClientRects().length > 0) ?? nodes[0] ?? null;
}

/** Build a PDF from the invoice currently on screen, so the file matches the preview. */
export async function purchaseInvoicePdf(orderNo?: string): Promise<jsPDF> {
  const element = findInvoice(orderNo);
  if (!element) {
    throw new Error("Invoice preview is not on the page");
  }
  return captureInvoice(element);
}

export async function downloadPurchaseInvoicePdf(
  fileName: string,
  orderNo?: string,
): Promise<void> {
  const doc = await purchaseInvoicePdf(orderNo);
  doc.save(fileName);
}

export async function purchaseInvoicePdfBase64(
  orderNo?: string,
): Promise<{ base64: string; blob: Blob }> {
  const doc = await purchaseInvoicePdf(orderNo);
  const url = doc.output("datauristring");
  const comma = url.indexOf(",");
  const base64 = comma >= 0 ? url.slice(comma + 1) : url;
  return { base64, blob: doc.output("blob") };
}
