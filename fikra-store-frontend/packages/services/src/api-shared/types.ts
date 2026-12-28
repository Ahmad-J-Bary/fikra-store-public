import type { MediaItem } from "@fikra/types";
/* API and domain DTO types shared by the feature api modules. */
export type ApiLocalized = { ar: string };

export type ApiDiscount = { type: string; value: number } | null;

export interface ApiProductColor {
  id: string;
  name: string;
  hex?: string | null;
  image?: string | null;
}

export interface ApiProduct {
  id: string;
  slug: string;
  name: ApiLocalized;
  description: ApiLocalized;
  details: ApiLocalized;
  category: string;
  priceUsd: number;
  wholesalePriceUsd: number | null;
  halfWholesalePriceUsd: number | null;
  /** Sent by the API only when the server stores the retail switch. */
  visibleToRetail?: boolean;
  visibleToHalf: boolean;
  visibleToWholesale: boolean;
  discount: ApiDiscount;
  availability: string;
  status: string;
  featured: boolean;
  isNew: boolean;
  hues: number[];
  imageUrl: string;
  images: string[];
  colors?: ApiProductColor[];
  videoUrl: string | null;
  stock: number;
  barcode?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiCategory {
  slug: string;
  name: ApiLocalized;
  active: boolean;
  order: number;
  image?: string;
  visibleToRetail?: boolean;
  visibleToHalf?: boolean;
  visibleToWholesale?: boolean;
}

export interface ApiOrder {
  id?: string;
  no: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  city: string;
  address: string;
  note: string;
  lines: {
    productId: string;
    name: ApiLocalized;
    unitUsd: number;
    qty: number;
    discountPct: number;
    colorName?: string;
    colorHex?: string;
  }[];
  shippingUsd?: number;
  status: string;
  paymentStatus: string;
  paymentCurrency: string;
  paymentRate?: number;
  totalUsd: number;
  couponCode?: string | null;
  couponDiscountUsd?: number;
  personalDiscountPct?: number;
  personalDiscountUsd?: number;
  invoicePdfToken?: string | null;
  invoicePdfReady?: boolean;
  marketerId?: string | null;
  marketerName?: string | null;
  commissionPct?: number;
  commissionUsd?: number;
  commissionStatus?: string;
  createdAt: string;
}

export interface ApiUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: string;
  isActive: boolean;
  /** retail, half or wholesale. Set by the admin. */
  priceTier?: string;
  /** USD or SYP. Chosen in the signed-in customer profile. */
  displayCurrency?: string;
  createdAt?: string;
}

export interface ApiDeliveryCity {
  id: string;
  name: string;
  shippingUsd: number;
  active: boolean;
  sortOrder: number;
}

export interface CreateOrderInput {
  items: { product_id: string; qty: number; color_id?: string | undefined }[];
  name: string;
  phone: string;
  city: string;
  address: string;
  note: string;
  /** The code the customer typed in the cart. The API checks it. */
  discount_code?: string | undefined;
  /** Total the customer saw. The API rejects the order with 409 when it changed. */
  expected_total?: number | undefined;
  /** USD or SYP chosen in the cart. */
  payment_currency?: string | undefined;
}

export type MarketerStatus = "pending" | "active" | "rejected" | "suspended";

export interface MarketerStats {
  ordersCount: number;
  ordersTotalUsd: number;
  pendingUsd: number;
  earnedUsd: number;
  paidUsd: number;
}

export interface MarketerOrder {
  no: string;
  createdAt: string;
  status: string;
  totalUsd: number;
  couponDiscountUsd: number;
  commissionUsd: number;
  commissionStatus: string;
}

export interface MarketerMe {
  id: string;
  fullName: string;
  phone: string;
  code: string;
  status: MarketerStatus;
  customerDiscountPct: number;
  commissionPct: number;
  personalDiscountPct: number;
  personalDiscountEnabled: boolean;
  codeActive: boolean;
  codeStartsAt: string | null;
  codeEndsAt: string | null;
  createdAt: string;
  stats: MarketerStats;
  orders: MarketerOrder[];
}

export interface MarketerAdminRow {
  id: string;
  fullName: string;
  phone: string;
  code: string;
  status: MarketerStatus;
  customerDiscountPct: number;
  commissionPct: number;
  personalDiscountPct: number;
  personalDiscountEnabled: boolean;
  codeActive: boolean;
  codeStartsAt: string | null;
  codeEndsAt: string | null;
  instagram: string;
  whatsapp: string;
  note: string;
  channels: string[];
  profileLink: string;
  payoutMethods: MarketerPayoutMethod[];
  payoutFav: string;
  createdAt: string;
  ordersCount: number;
  ordersTotalUsd: number;
  pendingUsd: number;
  earnedUsd: number;
  paidUsd: number;
}

export interface MarketerAdminOrder {
  no: string;
  createdAt: string;
  status: string;
  customerName: string;
  totalUsd: number;
  couponDiscountUsd: number;
  commissionUsd: number;
  commissionStatus: string;
  commissionPaidAt?: string | null;
}

export interface MarketerAdminDetail extends MarketerAdminRow {
  orders: MarketerAdminOrder[];
}

export interface MarketerDefaults {
  customerDiscountPct: number;
  commissionPct: number;
}

export type MarketerChannel =
  "instagram" | "tiktok" | "facebook" | "whatsapp" | "telegram" | "snapchat" | "website" | "other";

export type MarketerPayoutKey = "cash" | "shamcash" | "syriatel";

export interface MarketerPayoutMethod {
  k: string;
  details: { number: string };
}

export interface MarketerApplyInput {
  channels: string[];
  link?: string | undefined;
  links?: Record<string, string> | undefined;
  note?: string | undefined;
  methods: MarketerPayoutMethod[];
  fav: string;
  agree: boolean;
}

export type MerchantApplicationStatus = "pending" | "approved" | "rejected";

export interface MerchantApplication {
  id: string;
  phone: string;
  fullName: string;
  storeName: string;
  businessType: string;
  city: string;
  expectedQuantity: string;
  whatsapp: string;
  note: string;
  status: MerchantApplicationStatus;
  rejectionReason: string;
  createdAt: string;
  updatedAt: string;
  priceTier: string;
}

export interface MerchantApplicationState {
  application: MerchantApplication | null;
  priceTier: string;
}

export interface MerchantApplicationInput {
  phone: string;
  fullName: string;
  storeName: string;
  businessType: string;
  city: string;
  expectedQuantity: string;
  whatsapp?: string | undefined;
  note?: string | undefined;
}

export interface ApiMedia {
  id: string;
  url: string;
  fileName: string;
  originalName: string;
  mime: string;
  kind: string;
  sizeBytes: number;
  createdAt: string;
  usedIn: number;
}

export interface ApiMediaQuota {
  usedBytes: number;
  totalBytes: number;
  fileCount: number;
}

export interface MediaLibrary {
  items: MediaItem[];
  quota: ApiMediaQuota;
}

export interface NotificationItem {
  id: string;
  kind: string;
  title: { ar: string };
  body: { ar: string };
  /** Admin path of the related record, e.g. /admin/orders/FK-1024. */
  link: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationSummary {
  unread: number;
  unreadOrders: number;
  latestAt: string;
}

export interface StoreBranding {
  storeName: string;
  /** Also the browser tab icon. */
  logoUrl: string | null;
  /** The store WhatsApp number. It also receives the automatic order notifications. */
  whatsapp?: string | undefined;
}

/** The product left the catalog or is hidden from this customer type. */
export const ITEM_UNAVAILABLE = "item_unavailable";
