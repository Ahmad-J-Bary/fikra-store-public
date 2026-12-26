import { api } from "./api";
import { type OrderPdfInput } from "./pdf-export";
import type { Order, Product } from "./mock";
import { downloadInvoicePdf, invoicePdfPayload } from "@/modules/invoice/invoice-pdf";
import { invoiceLogoUrl, purchaseInvoiceModel } from "@/modules/invoice/purchase-invoice-model";

/** Everything the order PDF needs from the app state. */
export interface OrderPdfContext {
  products: Product[];
  storeName: string;
  logoUrl?: string | null | undefined;
  footerText?: string | undefined;
  dir: "rtl" | "ltr";
  t: (key: string, vars?: Record<string, string | number>) => string;
  money: (usd: number) => string;
  date: (iso: string, withTime?: boolean) => string;
}

export function buildOrderPdfInput(order: Order, ctx: OrderPdfContext): OrderPdfInput {
  return {
    order,
    products: ctx.products,
    storeName: ctx.storeName,
    logoUrl: ctx.logoUrl ?? undefined,
    footerText: ctx.footerText,
    dir: ctx.dir,
    money: ctx.money,
    dateText: ctx.date(order.createdAt, true),
    labels: {
      title: ctx.t("invoice.title"),
      orderNo: ctx.t("invoice.orderNo"),
      date: ctx.t("adminOrders.created"),
      customer: ctx.t("invoice.billTo"),
      phone: ctx.t("common.phone"),
      city: ctx.t("checkout.city"),
      address: ctx.t("checkout.address"),
      notes: ctx.t("common.notes"),
      item: ctx.t("invoice.item"),
      qty: ctx.t("invoice.qty"),
      unit: ctx.t("invoice.unit"),
      lineTotal: ctx.t("invoice.lineTotal"),
      discount: ctx.t("common.discount"),
      grandTotal: ctx.t("invoice.grandTotal"),
      couponDiscount:
        (order.personalDiscountUsd ?? 0) > 0
          ? ctx.t("coupon.personalLine", { pct: order.personalDiscountPct ?? 0 })
          : ctx.t("coupon.discountLine", { code: order.couponCode ?? "" }),
    },
    pageLabel: (page, total) => ctx.t("adminProducts.pdfPageOf", { page, total }),
    fileName: `order-${order.no}.pdf`,
  };
}

function invoiceModel(order: Order, ctx: OrderPdfContext) {
  return purchaseInvoiceModel(
    order,
    ctx.products,
    ctx.money,
    (iso) => ctx.date(iso),
    ctx.storeName,
    invoiceLogoUrl(ctx.logoUrl),
    order.paymentCurrency,
  );
}

export async function downloadOrderPdf(order: Order, ctx: OrderPdfContext): Promise<void> {
  await downloadInvoicePdf(invoiceModel(order, ctx));
}

export interface OrderWhatsAppResult {
  sent: boolean;
  configured: boolean;
  error?: string | undefined;
}

/** Builds the order PDF and sends it with the confirmation message to the store owner on WhatsApp. */
export async function sendOrderPdfToWhatsApp(
  order: Order,
  ctx: OrderPdfContext,
  message?: string,
): Promise<OrderWhatsAppResult> {
  const { base64 } = await invoicePdfPayload(invoiceModel(order, ctx));
  const fileName = `order-${order.no}.pdf`;
  const input: { fileName: string; pdfBase64: string; message?: string } = {
    fileName,
    pdfBase64: base64,
  };
  if (message) input.message = message;
  return api.sendOrderWhatsAppPdf(order.no, input);
}
