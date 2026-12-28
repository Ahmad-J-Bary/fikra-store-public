import { mediaUrl } from "@/shared/lib/api";
import type { Currency } from "@/shared/lib/format";
import {
  orderDiscountUsd,
  orderGrandUsd,
  orderPersonalDiscount,
  orderShippingUsd,
  orderTotalUsd,
  type Order,
  type Product,
} from "@/shared/lib/mock";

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
  barcode?: string | undefined;
  discountPct?: number | undefined;
  colorName?: string | undefined;
  colorHex?: string | undefined;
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
  discountLabel?: string | undefined;
  shipping?: string | undefined;
  grandTotal: string;
  paymentMethod: string;
  issuedAt: string;
  logoUrl: string;
  storeName: string;
  showBarcode?: boolean | undefined;
  currencyLabel?: string | undefined;
  rateLabel?: string | undefined;
};

export function purchaseInvoiceModel(
  order: Order,
  products: Product[],
  money: (usd: number) => string,
  date: (iso: string) => string,
  storeName: string,
  logoUrl = INVOICE_LOGO_FALLBACK,
  currency: Currency = "USD",
  extras?: {
    showBarcode?: boolean;
    currencyLabel?: string;
    rateLabel?: string;
  },
): PurchaseInvoiceModel {
  const address = [order.city.trim(), order.address.trim()].filter(Boolean).join(" — ");
  const discountUsd = orderDiscountUsd(order);
  const discount = discountUsd > 0 ? money(discountUsd) : undefined;
  const invoiceCurrency = order.invoice?.currency ?? currency;
  return {
    orderNo: order.no,
    invoiceNo: order.invoice?.no ?? order.no,
    customerName: order.customerName.trim() || "—",
    customerPhone: order.customerPhone.trim() || "—",
    address: address || "—",
    lines: order.lines.map((line) => {
      const product = products.find((item) => item.id === line.productId);
      const colors = product?.colors ?? [];
      const color =
        (line.colorName ? colors.find((item) => item.name === line.colorName) : undefined) ??
        (line.colorHex
          ? colors.find((item) => item.hex?.toLowerCase() === line.colorHex?.toLowerCase())
          : undefined);
      const image = mediaUrl(color?.image || product?.images?.[0] || colors[0]?.image);
      return {
        id: `${line.productId}:${line.colorName ?? ""}:${line.colorHex ?? ""}`,
        name: line.name.ar,
        ...(image ? { image } : {}),
        ...(extras?.showBarcode ? { barcode: product?.barcode ?? "—" } : {}),
        ...(line.discountPct > 0 ? { discountPct: line.discountPct } : {}),
        ...(line.colorName ? { colorName: line.colorName } : {}),
        ...(line.colorHex ? { colorHex: line.colorHex } : {}),
        qty: line.qty,
        unit: money(line.unitUsd),
        lineTotal: money(line.unitUsd * line.qty),
      };
    }),
    subtotal: money(orderTotalUsd(order)),
    ...(discount
      ? {
          discount,
          discountLabel: orderPersonalDiscount(order) ? "خصم شخصي للمسوق:" : "خصم الكوبون:",
        }
      : {}),
    ...(orderShippingUsd(order) > 0 ? { shipping: money(orderShippingUsd(order)) } : {}),
    grandTotal: money(orderGrandUsd(order)),
    paymentMethod:
      invoiceCurrency === "SYP" ? "عند الاستلام — ليرة سورية" : "عند الاستلام — دولار أمريكي",
    issuedAt: date(order.invoice?.issuedAt ?? order.createdAt),
    logoUrl,
    storeName,
    ...(extras?.showBarcode ? { showBarcode: true } : {}),
    ...(extras?.currencyLabel ? { currencyLabel: extras.currencyLabel } : {}),
    ...(extras?.rateLabel ? { rateLabel: extras.rateLabel } : {}),
  };
}
