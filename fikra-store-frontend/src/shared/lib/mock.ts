/**
 * Shared shop types and price helpers.
 * Business data (products, orders, customers) now comes from the Rust API.
 */

export type {
  ActivityEntry,
  Address,
  Availability,
  Category,
  CommissionStatus,
  Currency,
  Customer,
  Discount,
  Invoice,
  Localized,
  MediaItem,
  Order,
  OrderLine,
  OrderStatus,
  PaymentStatus,
  PriceTier,
  Product,
  ProductStatus,
} from "@fikra/types";

import type {
  Availability,
  Localized,
  Order,
  OrderLine,
  OrderStatus,
  PriceTier,
  Product,
} from "@fikra/types";

/** Which prices a customer may see. The admin sets this per customer. */
export const PRICE_TIERS: PriceTier[] = ["retail", "half", "wholesale"];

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

/* ---------- price helpers ---------- */
export function finalUsd(p: Product): number {
  if (!p.discount || p.discount.value <= 0) return p.priceUsd;
  if (p.discount.type === "percent") return Math.max(0, p.priceUsd * (1 - p.discount.value / 100));
  return Math.max(0, p.priceUsd - p.discount.value);
}

/**
 * Unit price for a wholesale tier at a given quantity.
 * Returns null when the customer has no wholesale access or no price is set.
 */
export function tierUnitUsd(p: Product, tier: PriceTier, _qty = 1): number | null {
  if (tier === "retail") return null;
  const half = p.halfWholesalePrice;
  const whole = p.wholesalePrice;
  if (tier === "wholesale") return whole ?? half ?? null;
  return half ?? whole ?? null;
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
  if (!p.discount || p.discount.value <= 0 || p.priceUsd === 0) return 0;
  return Math.max(0, Math.round((1 - finalUsd(p) / p.priceUsd) * 100));
}

/** A discount is shown only when it actually lowers the price. Zero stays hidden. */
export function hasDiscount(p: Product): boolean {
  return discountPct(p) > 0;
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

export const ORDER_STATUSES: OrderStatus[] = ["new", "confirmed", "completed", "cancelled"];

export const nextStatus: Record<OrderStatus, OrderStatus | null> = {
  new: "confirmed",
  confirmed: "completed",
  completed: null,
  cancelled: null,
};

export const statusKey = (s: OrderStatus) => `status.${s}` as const;
export const availabilityKey = (a: Availability) => `status.${a}` as const;
