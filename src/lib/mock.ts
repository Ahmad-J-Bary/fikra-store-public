/**
 * Shared shop types and price helpers.
 * Business data (products, orders, customers) now comes from the Rust API.
 */

export type Localized = { ar: string; en: string };
export type Availability = "available" | "limited" | "soldout";
export type ProductStatus = "draft" | "active";
export type OrderStatus = "new" | "confirmed" | "preparing" | "ready" | "completed" | "cancelled";
export type PaymentStatus = "unpaid" | "paid" | "refundedOutside";
export type Currency = "SYP" | "USD";

export type Discount = { type: "amount" | "percent"; value: number };

export interface Product {
  id: string;
  slug: string;
  name: Localized;
  description: Localized;
  details: Localized;
  category: string;
  priceUsd: number;
  discount: Discount | null;
  availability: Availability;
  status: ProductStatus;
  featured: boolean;
  isNew: boolean;
  hues: number[];
  /** Uploaded images from the media library. The first one is the main image. */
  images?: string[] | undefined;
  stock?: number | undefined;
  sku?: string | undefined;
  barcode?: string | undefined;
  videoUrl?: string | undefined;
  internalNote?: string | undefined;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  slug: string;
  name: Localized;
  active: boolean;
  order: number;
  /** Uploaded image path from the media library. */
  image?: string | undefined;
}

export interface Address {
  id: string;
  label: string;
  city: string;
  address: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
  addresses: Address[];
}

export interface OrderLine {
  productId: string;
  name: Localized;
  unitUsd: number;
  qty: number;
  discountPct: number;
}

export interface Invoice {
  no: string;
  currency: Currency;
  rate: number;
  issuedAt: string;
}

export interface TimelineEntry {
  id: string;
  at: string;
  label: Localized;
  actor: { ar: string; en: string };
}

export interface Order {
  no: string;
  customerId?: string | undefined;
  customerName: string;
  customerPhone: string;
  city: string;
  address: string;
  note: string;
  lines: OrderLine[];
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentCurrency: Currency;
  paidAt?: string | undefined;
  invoice?: Invoice | undefined;
  internalNotes: string;
  createdAt: string;
  timeline: TimelineEntry[];
}

export interface Banner {
  id: string;
  titleKey: string;
  bodyKey: string;
  title?: Localized;
  body?: Localized;
  hue: number;
  active: boolean;
  href: string;
  /** Uploaded slide image path from the media library. */
  image?: string | undefined;
}

export interface MediaItem {
  id: string;
  /** Original file name. */
  name: string;
  /** Path served by the API, for example `/media/abc.png`. */
  url: string;
  kind: "image" | "video";
  mime: string;
  /** Size in bytes. */
  size: number;
  createdAt: string;
  usedIn: number;
}

export interface ActivityEntry {
  id: string;
  at: string;
  actor: string;
  action: Localized;
  target: Localized;
  kind: "price" | "order" | "invoice" | "settings" | "security" | "product";
}

/* ---------- price helpers ---------- */
export function finalUsd(p: Product): number {
  if (!p.discount) return p.priceUsd;
  if (p.discount.type === "percent") return Math.max(0, p.priceUsd * (1 - p.discount.value / 100));
  return Math.max(0, p.priceUsd - p.discount.value);
}

export function discountPct(p: Product): number {
  if (!p.discount || p.priceUsd === 0) return 0;
  return Math.max(0, Math.round((1 - finalUsd(p) / p.priceUsd) * 100));
}

export function orderTotalUsd(o: Order): number {
  return o.lines.reduce((sum, l) => sum + l.unitUsd * l.qty, 0);
}

export function lineUsd(l: OrderLine): number {
  return l.unitUsd * l.qty;
}

export const ORDER_STATUSES: OrderStatus[] = [
  "new",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

export const nextStatus: Record<OrderStatus, OrderStatus | null> = {
  new: "confirmed",
  confirmed: "preparing",
  preparing: "ready",
  ready: "completed",
  completed: null,
  cancelled: null,
};

export const statusKey = (s: OrderStatus) => `status.${s}` as const;
export const availabilityKey = (a: Availability) => `status.${a}` as const;
