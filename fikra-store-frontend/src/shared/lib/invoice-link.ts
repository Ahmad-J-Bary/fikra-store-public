import type { Order } from "./mock";

function storeOrigin(origin?: string): string {
  return origin ?? (typeof window === "undefined" ? "" : window.location.origin.replace(/\/$/, ""));
}

/** Direct file URL for a stored invoice PDF, like /media/invoices/<token>.pdf. */
export function invoicePdfUrl(token: string, origin?: string): string {
  return `${storeOrigin(origin)}/media/invoices/${encodeURIComponent(token)}.pdf`;
}

/** Public invoice URL the store owner can open from WhatsApp. */
export function invoiceShareUrl(
  order: Pick<Order, "no" | "id" | "invoicePdfToken" | "invoicePdfReady">,
  origin?: string,
): string {
  if (order.invoicePdfReady && order.invoicePdfToken) {
    return invoicePdfUrl(order.invoicePdfToken, origin);
  }
  const path = `/invoice/${encodeURIComponent(order.no)}`;
  const key = order.id ? `?k=${encodeURIComponent(order.id)}` : "";
  return `${storeOrigin(origin)}${path}${key}`;
}
