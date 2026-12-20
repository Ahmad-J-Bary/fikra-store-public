import { mediaUrl } from "@/shared/lib/api";
import type { Currency } from "@/shared/lib/format";
import { orderGrandUsd, orderTotalUsd, type Order, type Product } from "@/shared/lib/mock";

/** White invoice paper uses the dark store mark, same as the light header. */
export const INVOICE_LOGO_FALLBACK = "/logo-dark.png";

/** Resolve the store logo for the invoice. Empty settings fall back to the public mark. */
export function invoiceLogoUrl(logo?: string | null): string {
  if (!logo) return INVOICE_LOGO_FALLBACK;
  if (/^(https?:)?\/\//.test(logo) || logo.startsWith("data:") || logo.startsWith("blob:")) {
    return logo;
  }
  return mediaUrl(logo) ?? (logo.startsWith("/") ? logo : INVOICE_LOGO_FALLBACK);
}

export type PurchaseInvoiceLine = {
  id: string;
  name: string;
  image?: string | undefined;
  qty: number;
  unit: string;
  lineTotal: string;
};

export type PurchaseInvoiceModel = {
  orderNo: string;
  invoiceNo: string;
  customerName: string;
  customerPhone: string;
  address: string;
  lines: PurchaseInvoiceLine[];
  subtotal: string;
  discount?: string | undefined;
  grandTotal: string;
  paymentMethod: string;
  issuedAt: string;
  logoUrl: string;
  storeName: string;
};

export function purchaseInvoiceModel(
  order: Order,
  products: Product[],
  money: (usd: number) => string,
  date: (iso: string) => string,
  storeName: string,
  logoUrl = INVOICE_LOGO_FALLBACK,
  currency: Currency = "USD",
): PurchaseInvoiceModel {
  const address = [order.city.trim(), order.address.trim()].filter(Boolean).join(" — ");
  const discount =
    order.couponDiscountUsd && order.couponDiscountUsd > 0
      ? money(order.couponDiscountUsd)
      : undefined;
  return {
    orderNo: order.no,
    invoiceNo: order.invoice?.no ?? order.no,
    customerName: order.customerName.trim() || "—",
    customerPhone: order.customerPhone.trim() || "—",
    address: address || "—",
    lines: order.lines.map((line) => {
      const product = products.find((item) => item.id === line.productId);
      const image = mediaUrl(product?.images?.[0] ?? product?.colors?.[0]?.image);
      return {
        id: line.productId,
        name: line.name.ar,
        ...(image ? { image } : {}),
        qty: line.qty,
        unit: money(line.unitUsd),
        lineTotal: money(line.unitUsd * line.qty),
      };
    }),
    subtotal: money(orderTotalUsd(order)),
    ...(discount ? { discount } : {}),
    grandTotal: money(orderGrandUsd(order)),
    paymentMethod: currency === "SYP" ? "عند الاستلام — ليرة سورية" : "عند الاستلام — دولار أمريكي",
    issuedAt: date(order.createdAt),
    logoUrl,
    storeName,
  };
}
