/**
 * Shared shop types and price helpers.
 * Business data (products, orders, customers) now comes from the Rust API.
 */

export type Localized = { ar: string; en: string };
export type Availability = "available" | "limited" | "soldout";
export type ProductStatus = "draft" | "active" | "unpublished";
export type OrderStatus = "new" | "confirmed" | "completed" | "cancelled";
export type PaymentStatus = "unpaid" | "paid" | "refundedOutside";
export type Currency = "SYP" | "USD";
export type CommissionStatus = "none" | "pending" | "earned" | "paid" | "void";

export type Discount = { type: "amount" | "percent"; value: number };

export interface Product {
  id: string;
  slug: string;
  name: Localized;
  description: Localized;
  details: Localized;
  category: string;
  priceUsd: number;
  /** Unit price in USD for approved wholesale customers. */
  wholesalePrice?: number | undefined;
  /** Unit price in USD while the quantity stays at or below the threshold. */
  halfWholesalePrice?: number | undefined;
  /** First quantity where the half-wholesale price applies. Below it the retail price applies. */
  halfWholesaleMinQty?: number | undefined;
  /** First quantity where the wholesale price applies. Below it the half-wholesale price applies. */
  wholesaleMinQty?: number | undefined;
  /** The admin can hide the product from retail customers. */
  visibleToRetail?: boolean | undefined;
  /** The admin can hide the product from the half-wholesale tier. */
  visibleToHalf?: boolean | undefined;
  /** The admin can hide the product from the wholesale tier. */
  visibleToWholesale?: boolean | undefined;
  discount: Discount | null;
  availability: Availability;
  status: ProductStatus;
  featured: boolean;
  isNew: boolean;
  hues: number[];
  /** Uploaded images from the media library. The first one is the main image. */
  images?: string[] | undefined;
  stock?: number | undefined;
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
  /** The admin can hide the category and its products from the retail tier. */
  visibleToRetail?: boolean | undefined;
  /** The admin can hide the category and its products from the half-wholesale tier. */
  visibleToHalf?: boolean | undefined;
  /** The admin can hide the category and its products from the wholesale tier. */
  visibleToWholesale?: boolean | undefined;
}

export interface Address {
  id: string;
  label: string;
  city: string;
  address: string;
}

/** Which prices a customer may see. The admin sets this per customer. */
export type PriceTier = "retail" | "half" | "wholesale";

export const PRICE_TIERS: PriceTier[] = ["retail", "half", "wholesale"];

export interface Customer {
  id: string;
  name: string;
  phone: string;
  /** Wholesale access granted by the admin. Retail customers see normal prices only. */
  priceTier: PriceTier;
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
  /** The marketer discount code entered by the customer, when used. */
  couponCode?: string | undefined;
  /** The discount amount in USD, taken from the order total. */
  couponDiscountUsd?: number | undefined;
  marketerId?: string | undefined;
  marketerName?: string | undefined;
  commissionPct?: number | undefined;
  commissionUsd?: number | undefined;
  commissionStatus?: CommissionStatus | undefined;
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

/**
 * Unit price for a wholesale tier at a given quantity.
 * Returns null when the customer has no wholesale access or no price is set.
 */
export function tierUnitUsd(p: Product, tier: PriceTier, qty = 1): number | null {
  if (tier === "retail") return null;
  const half = p.halfWholesalePrice;
  const whole = p.wholesalePrice;
  const halfFrom = p.halfWholesaleMinQty ?? 1;
  const wholesaleFrom = p.wholesaleMinQty ?? 10;
  if (qty >= wholesaleFrom && whole != null) return whole;
  if (qty >= halfFrom) return half ?? whole ?? null;
  return null;
}

/**
 * True when the tier may see this product or category.
 * Each tier can be hidden by the admin; the item shows when nothing is set.
 */
export function tierVisible(
  item: {
    visibleToRetail?: boolean | undefined;
    visibleToHalf?: boolean | undefined;
    visibleToWholesale?: boolean | undefined;
  },
  tier: PriceTier,
): boolean {
  if (tier === "half") return item.visibleToHalf ?? true;
  if (tier === "wholesale") return item.visibleToWholesale ?? true;
  return item.visibleToRetail ?? true;
}

/** The unit price a customer pays: the tier price when it exists, else the retail price. */
export function unitUsdFor(p: Product, tier: PriceTier, qty = 1): number {
  return tierUnitUsd(p, tier, qty) ?? finalUsd(p);
}

export function discountPct(p: Product): number {
  if (!p.discount || p.priceUsd === 0) return 0;
  return Math.max(0, Math.round((1 - finalUsd(p) / p.priceUsd) * 100));
}

export function orderTotalUsd(o: Order): number {
  return o.lines.reduce((sum, l) => sum + l.unitUsd * l.qty, 0);
}

/** What the customer pays after the coupon discount. */
export function orderGrandUsd(o: Order): number {
  return Math.max(0, orderTotalUsd(o) - (o.couponDiscountUsd ?? 0));
}

export function lineUsd(l: OrderLine): number {
  return l.unitUsd * l.qty;
}

export const ORDER_STATUSES: OrderStatus[] = [
  "new",
  "confirmed",
  "completed",
  "cancelled",
];

export const nextStatus: Record<OrderStatus, OrderStatus | null> = {
  new: "confirmed",
  confirmed: "completed",
  completed: null,
  cancelled: null,
};

export const statusKey = (s: OrderStatus) => `status.${s}` as const;
export const availabilityKey = (a: Availability) => `status.${a}` as const;
