import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { api } from "@/shared/lib/api";
import { downloadPurchaseInvoicePdf, purchaseInvoicePdfBase64 } from "@/shared/lib/pdf-export";
import { wait } from "@/shared/lib/pdf/shared";
import type { Order } from "@/shared/lib/mock";
import { PurchaseInvoice } from "./PurchaseInvoice";
import type { PurchaseInvoiceModel } from "./purchase-invoice-model";

function findInvoice(orderNo: string): HTMLElement | null {
  return (
    Array.from(document.querySelectorAll<HTMLElement>("[data-purchase-invoice]")).find(
      (node) =>
        node.dataset["orderNo"] === orderNo &&
        node.getClientRects().length > 0 &&
        !node.closest("[data-invoice-fit]"),
    ) ?? null
  );
}

async function withInvoiceElement<T>(
  model: PurchaseInvoiceModel,
  run: (element: HTMLElement) => Promise<T>,
): Promise<T> {
  const existing = findInvoice(model.orderNo);
  if (existing) return run(existing);

  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText =
    "position:fixed;top:0;left:-20000px;width:780px;background:#fff;z-index:-1;pointer-events:none;";
  document.body.appendChild(host);
  const root = createRoot(host);
  root.render(createElement(PurchaseInvoice, { model }));
  try {
    await wait(80);
    const element = host.querySelector<HTMLElement>("[data-purchase-invoice]");
    if (!element) throw new Error("Invoice preview is not on the page");
    return await run(element);
  } finally {
    root.unmount();
    host.remove();
  }
}

export async function downloadInvoicePdf(model: PurchaseInvoiceModel): Promise<void> {
  await withInvoiceElement(model, async () => {
    await downloadPurchaseInvoicePdf(`invoice-${model.invoiceNo}.pdf`, model.orderNo);
  });
}

export async function invoicePdfPayload(model: PurchaseInvoiceModel): Promise<{ base64: string }> {
  return withInvoiceElement(model, async () => purchaseInvoicePdfBase64(model.orderNo));
}

/** Store the PDF, then return the order whose share link points at that file. */
export async function storeInvoicePdf(order: Order, model: PurchaseInvoiceModel): Promise<Order> {
  const { base64 } = await invoicePdfPayload(model);
  return api.uploadInvoicePdf(order.no, base64);
}
