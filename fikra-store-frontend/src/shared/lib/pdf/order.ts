/** Order invoice PDF, including the base64 form sent to WhatsApp. */

import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";
import { mediaUrl } from "../api";
import {
  orderDiscountUsd,
  orderGrandUsd,
  orderShippingUsd,
  orderTotalUsd,
  type Order,
  type Product,
} from "../mock";
import {
  BORDER,
  DOC_W,
  FONT,
  HEAD_BG,
  IMG,
  INK,
  MARGIN_BOTTOM,
  MARGIN_TOP,
  MM_W,
  MUTED,
  PAGE_H,
  PX_MM,
  SCALE,
  TONES,
  ZEBRA,
  esc,
  footerCanvas,
  settleImages,
  wait,
} from "./shared";

/* ---------- order / invoice PDF ---------- */

export interface OrderPdfInput {
  order: Order;
  /** Used for the product image in each row. A missing product shows a colored tile. */
  products: Product[];
  storeName: string;
  logoUrl?: string | undefined;
  footerText?: string | undefined;
  dir: "rtl" | "ltr";
  money: (usd: number) => string;
  dateText: string;
  labels: {
    title: string;
    orderNo: string;
    date: string;
    customer: string;
    phone: string;
    city: string;
    address: string;
    notes: string;
    item: string;
    qty: string;
    unit: string;
    lineTotal: string;
    discount: string;
    grandTotal: string;
    couponDiscount: string;
  };
  pageLabel: (page: number, total: number) => string;
  fileName: string;
}

function orderRowHtml(input: OrderPdfInput, line: Order["lines"][number], index: number): string {
  const product = input.products.find((item) => item.id === line.productId);
  const image = mediaUrl(product?.images?.[0]);
  const hue = product?.hues?.[0] ?? 140;
  const hue2 = product?.hues?.[1] ?? hue + 40;
  const art = `linear-gradient(140deg, hsl(${hue} 52% 90%), hsl(${hue2} 42% 82%))`;
  const img = image
    ? `<img src="${esc(image)}" crossorigin="anonymous" alt="" style="width:${IMG}px;height:${IMG}px;display:block;object-fit:cover" />`
    : "";
  const colorDot = line.colorHex
    ? `<span style="display:inline-block;width:10px;height:10px;border-radius:999px;background:${esc(line.colorHex)};border:1px solid rgba(0,0,0,0.15);margin-inline-end:6px;vertical-align:middle"></span>`
    : "";
  const name = `${colorDot}${esc(line.name.ar || line.name.ar)}`;
  const discount =
    line.discountPct > 0
      ? `<div style="margin-top:4px"><span style="display:inline-block;border-radius:999px;padding:2px 9px;font-size:9px;font-weight:700;background:${TONES.muted.bg};color:${TONES.muted.fg}">${esc(input.labels.discount)} -${line.discountPct}%</span></div>`
      : "";
  return `<tr data-order-row style="background:${index % 2 === 1 ? ZEBRA : "#ffffff"}">
<td style="padding:10px;vertical-align:middle;border-top:${index === 0 ? "0" : "1px solid #eef1e7"}">
<div style="display:flex;align-items:center;gap:16px;min-width:0">
<div style="flex:0 0 auto;width:${IMG}px;height:${IMG}px;border-radius:22px;overflow:hidden;background:${art}">${img}</div>
<div style="min-width:0">
<div style="font-weight:700;font-size:12px;line-height:1.4;color:${INK}">${name}</div>
${discount}
</div>
</div>
</td>
<td style="padding:10px;vertical-align:middle;text-align:center;font-size:11px;color:${INK};direction:ltr">${line.qty}</td>
<td style="padding:10px;vertical-align:middle;text-align:end;font-size:11px;color:${INK};direction:ltr;white-space:nowrap">${esc(input.money(line.unitUsd))}</td>
<td style="padding:10px;vertical-align:middle;text-align:end;font-size:11px;font-weight:700;color:${INK};direction:ltr;white-space:nowrap">${esc(input.money(line.unitUsd * line.qty))}</td>
</tr>`;
}

function orderHtml(input: OrderPdfInput): string {
  const { order, labels } = input;
  const logo = input.logoUrl
    ? `<img src="${esc(input.logoUrl)}" crossorigin="anonymous" alt="" style="width:64px;height:64px;object-fit:contain;border-radius:14px" />`
    : "";
  const head = `<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;border-bottom:1px solid ${BORDER};padding-bottom:14px">
<div style="display:flex;align-items:center;gap:12px">${logo}<div style="font-size:17px;font-weight:700;color:${INK}">${esc(input.storeName)}</div></div>
<div style="text-align:end">
<div style="font-size:20px;font-weight:700;color:${INK}">${esc(labels.title)}</div>
<div style="font-size:12px;font-weight:700;color:${INK};margin-top:4px;direction:ltr">${esc(order.no)}</div>
<div style="font-size:10px;color:${MUTED};margin-top:2px">${esc(labels.date)}: ${esc(input.dateText)}</div>
</div>
</div>`;

  const customer = `<div style="display:flex;gap:24px;padding:12px 0;border-bottom:1px solid ${BORDER}">
<div style="flex:1;min-width:0">
<div style="font-size:9.5px;font-weight:700;color:${MUTED};margin-bottom:3px">${esc(labels.customer)}</div>
<div style="font-size:12px;font-weight:700;color:${INK}">${esc(order.customerName)}</div>
<div style="font-size:10px;color:${MUTED};margin-top:2px;direction:ltr">${esc(order.customerPhone)}</div>
</div>
<div style="flex:1;min-width:0">
<div style="font-size:9.5px;font-weight:700;color:${MUTED};margin-bottom:3px">${esc(labels.city)} / ${esc(labels.address)}</div>
<div style="font-size:10.5px;color:${INK}">${esc(order.city)}</div>
<div style="font-size:10.5px;color:${MUTED}">${esc(order.address)}</div>
${order.note ? `<div style="font-size:10px;color:${MUTED};margin-top:4px">${esc(labels.notes)}: ${esc(order.note)}</div>` : ""}
</div>
</div>`;

  const th = [labels.item, labels.qty, labels.unit, labels.lineTotal]
    .map(
      (label) =>
        `<th style="background:${HEAD_BG};color:${MUTED};font-size:9.5px;font-weight:700;padding:9px 10px;text-align:start;white-space:nowrap;border-bottom:1px solid ${BORDER}">${esc(label)}</th>`,
    )
    .join("");
  const rows = order.lines.map((line, index) => orderRowHtml(input, line, index)).join("");
  const table = `<div style="margin-top:12px;border:1px solid ${BORDER};border-radius:14px;overflow:hidden;background:#fff">
<table style="width:100%;border-collapse:collapse;table-layout:auto">
<thead><tr>${th}</tr></thead>
<tbody>${rows}</tbody>
</table></div>`;

  const couponRow =
    orderDiscountUsd(order) > 0
      ? `<div style="display:flex;justify-content:space-between;gap:16px;margin-bottom:2px">
<span style="font-size:10px;color:${MUTED}">${esc(labels.couponDiscount)}</span>
<span style="font-size:11px;font-weight:700;color:${INK};direction:ltr">-${esc(input.money(orderDiscountUsd(order)))}</span>
</div>
<div style="display:flex;justify-content:space-between;gap:16px;margin-bottom:6px">
<span style="font-size:10px;color:${MUTED}">${esc(labels.lineTotal)}</span>
<span style="font-size:11px;color:${INK};direction:ltr">${esc(input.money(orderTotalUsd(order)))}</span>
</div>`
      : "";
  const shippingRow =
    orderShippingUsd(order) > 0
      ? `<div style="display:flex;justify-content:space-between;gap:16px;margin-bottom:6px">
<span style="font-size:10px;color:${MUTED}">رسوم التوصيل:</span>
<span style="font-size:11px;color:${INK};direction:ltr">${esc(input.money(orderShippingUsd(order)))}</span>
</div>`
      : "";
  const total = `<div style="display:flex;justify-content:flex-end;margin-top:12px">
<div style="min-width:220px;border:1px solid ${BORDER};border-radius:14px;padding:12px 14px;background:#fff;display:block">
${couponRow}${shippingRow}
<div style="display:flex;justify-content:space-between;gap:16px">
<span style="font-size:11px;color:${MUTED}">${esc(labels.grandTotal)}</span>
<span style="font-size:15px;font-weight:700;color:${INK};direction:ltr">${esc(input.money(orderGrandUsd(order)))}</span>
</div></div></div>`;

  const footer = input.footerText
    ? `<div style="margin-top:14px;font-size:9.5px;color:${MUTED}">${esc(input.footerText)}</div>`
    : "";

  return `${head}${customer}${table}${total}${footer}`;
}

async function buildOrderPdfDoc(input: OrderPdfInput): Promise<jsPDF> {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = `position:fixed;top:0;left:-20000px;width:${DOC_W}px;padding:0;margin:0;background:#ffffff;color:${INK};font-family:${FONT};box-sizing:border-box;z-index:-1;pointer-events:none;`;
  host.setAttribute("dir", input.dir);
  document.body.appendChild(host);

  try {
    await document.fonts.ready;
    host.innerHTML = `<div style="width:${DOC_W}px;background:#ffffff;box-sizing:border-box;padding:4px 2px">${orderHtml(input)}</div>`;
    await settleImages(host);
    await wait(40);

    const element = host.firstElementChild as HTMLElement;
    const canvas = await html2canvas(element, {
      scale: SCALE,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
      imageTimeout: 12000,
    });

    // Slice the tall page into A4 pages. Cuts go between rows when possible.
    const usableCss = (PAGE_H - MARGIN_TOP - MARGIN_BOTTOM) / PX_MM;
    const pxPerCss = canvas.width / DOC_W;
    const elementBox = element.getBoundingClientRect();
    const rows = Array.from(element.querySelectorAll<HTMLElement>("[data-order-row]")).map(
      (row) => {
        const box = row.getBoundingClientRect();
        return { top: box.top - elementBox.top, bottom: box.bottom - elementBox.top };
      },
    );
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

      const footer = footerCanvas({
        start: input.storeName,
        end: input.pageLabel(index + 1, slices.length),
        dir: input.dir,
      });
      const footerH = (footer.height * MM_W) / footer.width;
      doc.addImage(
        footer.toDataURL("image/png"),
        "PNG",
        12,
        PAGE_H - MARGIN_BOTTOM + 4,
        MM_W,
        footerH,
        undefined,
        "FAST",
      );
    }
    return doc;
  } finally {
    host.remove();
  }
}

export async function exportOrderPdf(input: OrderPdfInput): Promise<void> {
  const doc = await buildOrderPdfDoc(input);
  doc.save(input.fileName);
}

export async function orderPdfBase64(
  input: OrderPdfInput,
): Promise<{ fileName: string; base64: string }> {
  const doc = await buildOrderPdfDoc(input);
  const url = doc.output("datauristring");
  const comma = url.indexOf(",");
  return { fileName: input.fileName, base64: comma >= 0 ? url.slice(comma + 1) : url };
}
