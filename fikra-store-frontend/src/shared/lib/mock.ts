/**
 * Shared shop types and price helpers.
 * Business data (products, orders, customers) now comes from the Rust API.
 */

export type {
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
 * The price this tier pays. A merchant never borrows another tier's price.
 * Returns null when the customer is retail or that tier has no positive price.
 */
export function tierUnitUsd(p: Product, tier: PriceTier, _qty = 1): number | null {
  if (tier === "retail") return null;
  const price = tier === "wholesale" ? p.wholesalePrice : p.halfWholesalePrice;
  return price != null && price > 0 ? price : null;
}

/** The price shown to this customer. Retail uses the discounted list price. */
export function customerPriceUsd(p: Product, tier: PriceTier): number | null {
  if (tier === "retail") {
    const price = finalUsd(p);
    return price > 0 ? price : null;
  }
  return tierUnitUsd(p, tier);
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

/** True when this customer type is offered the product: the switch is on and the tier price exists. */
export function offeredToTier(p: Product, tier: PriceTier): boolean {
  if (!tierVisible(p, tier)) return false;
  if (tier === "retail") return p.priceUsd > 0;
  return tierUnitUsd(p, tier) != null;
}

/** The unit price a customer pays. Null when this tier is not offered a price. */
export function unitUsdFor(p: Product, tier: PriceTier, _qty = 1): number | null {
  return customerPriceUsd(p, tier);
}

export function discountPct(p: Product): number {
  if (!p.discount || p.discount.value <= 0 || p.priceUsd === 0) return 0;
  return Math.max(0, Math.round((1 - finalUsd(p) / p.priceUsd) * 100));
}

/** A discount is shown only when it actually lowers the price. Zero stays hidden. */
export function hasDiscount(p: Product): boolean {
  return discountPct(p) > 0;
}

/** Retail sales apply only to retail customers. Merchant tiers pay their own price. */
export function customerDiscountPct(p: Product, tier: PriceTier): number {
  return tier === "retail" ? discountPct(p) : 0;
}

export function customerHasDiscount(p: Product, tier: PriceTier): boolean {
  return customerDiscountPct(p, tier) > 0;
}

export function orderTotalUsd(o: Order): number {
  return o.lines.reduce((sum, l) => sum + l.unitUsd * l.qty, 0);
}

/** Coupon or personal discount on this order. The two never stack. */
export function orderDiscountUsd(o: Order): number {
  return (o.couponDiscountUsd ?? 0) + (o.personalDiscountUsd ?? 0);
}

export function orderPersonalDiscount(o: Order): boolean {
  return (o.personalDiscountUsd ?? 0) > 0;
}

/** Delivery fee on this order. */
export function orderShippingUsd(o: Order): number {
  return o.shippingUsd ?? 0;
}

/** What the buyer pays after the coupon or personal discount, with delivery. */
export function orderGrandUsd(o: Order): number {
  return Math.max(0, orderTotalUsd(o) - orderDiscountUsd(o)) + orderShippingUsd(o);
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
