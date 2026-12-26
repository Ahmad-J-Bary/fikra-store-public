import type { Localized } from "./home.ts";

export type { Localized };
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
  wholesalePrice?: number | undefined;
  halfWholesalePrice?: number | undefined;
  visibleToRetail?: boolean | undefined;
  visibleToHalf?: boolean | undefined;
  visibleToWholesale?: boolean | undefined;
  discount: Discount | null;
  availability: Availability;
  status: ProductStatus;
  featured: boolean;
  isNew: boolean;
  hues: number[];
  images?: string[] | undefined;
  colors?:
    | {
        id: string;
        name: string;
        hex?: string | undefined;
        image?: string | undefined;
      }[]
    | undefined;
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
  image?: string | undefined;
  visibleToRetail?: boolean | undefined;
  visibleToHalf?: boolean | undefined;
  visibleToWholesale?: boolean | undefined;
}

export interface Address {
  id: string;
  label: string;
  city: string;
  address: string;
}

export type PriceTier = "retail" | "half" | "wholesale";

export interface Customer {
  id: string;
  name: string;
  phone: string;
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
  id?: string | undefined;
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
  /** USD to SYP rate frozen when the order was placed. USD orders store 1. */
  paymentRate?: number | undefined;
  paidAt?: string | undefined;
  invoice?: Invoice | undefined;
  internalNotes: string;
  createdAt: string;
  couponCode?: string | undefined;
  couponDiscountUsd?: number | undefined;
  personalDiscountPct?: number | undefined;
  personalDiscountUsd?: number | undefined;
  invoicePdfToken?: string | undefined;
  invoicePdfReady?: boolean | undefined;
  marketerId?: string | undefined;
  marketerName?: string | undefined;
  commissionPct?: number | undefined;
  commissionUsd?: number | undefined;
  commissionStatus?: CommissionStatus | undefined;
}

export interface MediaItem {
  id: string;
  name: string;
  url: string;
  kind: "image" | "video";
  mime: string;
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
