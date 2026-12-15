import type {
  ActivityEntry,
  Category,
  MediaItem,
  CommissionStatus,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
} from "./mock";
import { DEMO_ADMIN } from "./store-config";

// In development the dev server proxies `/api` and `/media` to the backend, so a
// relative path keeps the call same-origin and the cookie works on any host.
// For a split deployment set VITE_API_URL, e.g. https://api.example.com/api/v1.
const BASE = (import.meta.env["VITE_API_URL"] as string | undefined) ?? "/api/v1";

/** API origin without the `/api/v1` suffix. Used to build file URLs. */
export const API_ORIGIN = /^https?:/.test(BASE) ? BASE.replace(/\/api\/v1\/?$/, "") : "";

/** Turn a media path from the API into a full URL the browser can load. */
export function mediaUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

type ApiLocalized = { ar: string; en: string };

type ApiDiscount = { type: string; value: number } | null;

interface ApiProduct {
  id: string;
  slug: string;
  name: ApiLocalized;
  description: ApiLocalized;
  details: ApiLocalized;
  category: string;
  priceUsd: number;
  wholesalePriceUsd: number | null;
  halfWholesalePriceUsd: number | null;
  halfWholesaleMinQty: number;
  wholesaleMinQty: number;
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
  videoUrl: string | null;
  stock: number;
  barcode?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ApiCategory {
  slug: string;
  name: ApiLocalized;
  active: boolean;
  order: number;
  image?: string;
  visibleToRetail?: boolean;
  visibleToHalf?: boolean;
  visibleToWholesale?: boolean;
}

function tierQuery(tier?: string, phone?: string): string {
  const params = new URLSearchParams();
  if (tier) params.set("tier", tier);
  if (phone) params.set("phone", phone);
  const text = params.toString();
  return text ? `?${text}` : "";
}

function toCategory(c: ApiCategory): Category {
  return {
    slug: c.slug,
    name: c.name,
    active: c.active,
    order: c.order,
    image: c.image || undefined,
    visibleToRetail: c.visibleToRetail,
    visibleToHalf: c.visibleToHalf,
    visibleToWholesale: c.visibleToWholesale,
  };
}

interface ApiOrder {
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
  }[];
  status: string;
  paymentStatus: string;
  paymentCurrency: string;
  totalUsd: number;
  couponCode?: string | null;
  couponDiscountUsd?: number;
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
  createdAt?: string;
}

export interface CreateOrderInput {
  items: { product_id: string; qty: number }[];
  name: string;
  phone: string;
  city: string;
  address: string;
  note: string;
  /** The code the customer typed in the cart. The API checks it. */
  discount_code?: string | undefined;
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
  instagram: string;
  whatsapp: string;
  note: string;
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

export interface MarketerApplyInput {
  fullName: string;
  phone: string;
  password: string;
  instagram?: string | undefined;
  whatsapp?: string | undefined;
  note?: string | undefined;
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

interface ApiMedia {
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

interface ApiMediaQuota {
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
  title: { ar: string; en: string };
  body: { ar: string; en: string };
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

export class ApiError extends Error {
  /** A machine readable reason from the API. Used to handle an error without a message. */
  code?: string;
}

/** The product left the catalog or is hidden from this customer type. */
export const ITEM_UNAVAILABLE = "item_unavailable";

let adminSession: Promise<void> | null = null;

async function openAdminSession() {
  try {
    const me = await request<{ success: boolean; user: ApiUser }>("/auth/me");
    if (me.user.role === "admin") return;
  } catch {
    /* no session cookie yet */
  }
  await request<{ success: boolean; user: ApiUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(DEMO_ADMIN),
  });
}

/**
 * The admin area can be opened from the demo role switch without a login form.
 * The media endpoints need a real session, so open one with the seed admin.
 */
export function ensureAdminSession(): Promise<void> {
  if (!adminSession) {
    adminSession = openAdminSession().catch((error: unknown) => {
      adminSession = null;
      throw error;
    });
  }
  return adminSession;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isForm = init?.body instanceof FormData;
  // The browser sets the multipart boundary itself, so FormData gets no header.
  const options: RequestInit = isForm
    ? { credentials: "include", ...init }
    : { credentials: "include", headers: { "Content-Type": "application/json" }, ...init };
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, options);
  } catch {
    throw new ApiError(`Cannot reach the API at ${BASE}. Is the backend running?`);
  }

  const text = await response.text();
  const data: unknown = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${response.status})`;
    const code =
      typeof data === "object" && data !== null && "code" in data
        ? String((data as { code: unknown }).code)
        : undefined;
    const error = new ApiError(message);
    if (code) error.code = code;
    throw error;
  }

  return data as T;
}

function toProduct(p: ApiProduct): Product {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    details: p.details,
    category: p.category,
    priceUsd: p.priceUsd,
    wholesalePrice: p.wholesalePriceUsd ?? undefined,
    halfWholesalePrice: p.halfWholesalePriceUsd ?? undefined,
    halfWholesaleMinQty: p.halfWholesaleMinQty || undefined,
    wholesaleMinQty: p.wholesaleMinQty || undefined,
    visibleToRetail: p.visibleToRetail,
    visibleToHalf: p.visibleToHalf,
    visibleToWholesale: p.visibleToWholesale,
    discount:
      p.discount && (p.discount.type === "percent" || p.discount.type === "amount")
        ? { type: p.discount.type, value: p.discount.value }
        : null,
    availability: p.availability as Product["availability"],
    status: p.status === "draft" || p.status === "unpublished" ? p.status : "active",
    featured: p.featured,
    isNew: p.isNew,
    hues: p.hues.length > 0 ? p.hues : [142, 86],
    images: p.images ?? [],
    videoUrl: p.videoUrl ?? undefined,
    stock: p.stock,
    barcode: p.barcode ?? undefined,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

function toMedia(m: ApiMedia): MediaItem {
  return {
    id: m.id,
    name: m.originalName,
    url: m.url,
    kind: m.kind === "video" ? "video" : "image",
    mime: m.mime,
    size: m.sizeBytes,
    createdAt: m.createdAt,
    usedIn: m.usedIn,
  };
}

function productPayload(p: Product) {
  return {
    name_ar: p.name.ar,
    name_en: p.name.en,
    description_ar: p.description.ar,
    description_en: p.description.en,
    details_ar: p.details.ar,
    details_en: p.details.en,
    category: p.category,
    price_usd: p.priceUsd,
    wholesale_price_usd: p.wholesalePrice ?? null,
    half_wholesale_price_usd: p.halfWholesalePrice ?? null,
    half_wholesale_min_qty: p.halfWholesaleMinQty ?? 1,
    wholesale_min_qty: p.wholesaleMinQty ?? 10,
    visible_to_retail: p.visibleToRetail ?? true,
    visible_to_half: p.visibleToHalf ?? true,
    visible_to_wholesale: p.visibleToWholesale ?? true,
    discount: p.discount ? { type: p.discount.type, value: p.discount.value } : null,
    availability: p.availability,
    status: p.status,
    featured: p.featured,
    is_new: p.isNew,
    hues: p.hues,
    images: p.images ?? [],
    video_url: p.videoUrl ?? null,
    stock: p.stock ?? 0,
    barcode: p.barcode || null,
  };
}

function toOrder(o: ApiOrder): Order {
  return {
    no: o.no,
    customerId: o.customerId ?? undefined,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    city: o.city,
    address: o.address,
    note: o.note,
    lines: o.lines.map((line) => ({
      productId: line.productId,
      name: line.name,
      unitUsd: line.unitUsd,
      qty: line.qty,
      discountPct: line.discountPct,
    })),
    status: (o.status === "preparing" || o.status === "ready"
      ? "confirmed"
      : o.status) as OrderStatus,
    paymentStatus: o.paymentStatus as PaymentStatus,
    paymentCurrency: o.paymentCurrency === "SYP" ? "SYP" : "USD",
    internalNotes: "",
    createdAt: o.createdAt,
    couponCode: o.couponCode ?? undefined,
    couponDiscountUsd: o.couponDiscountUsd ?? 0,
    marketerId: o.marketerId ?? undefined,
    marketerName: o.marketerName ?? undefined,
    commissionPct: o.commissionPct ?? 0,
    commissionUsd: o.commissionUsd ?? 0,
    commissionStatus: (o.commissionStatus ?? "none") as CommissionStatus,
  };
}

export const api = {
  /**
   * The API drops the rows the customer type may not see. It reads the type from
   * the signed-in session, or from `phone` (the type the admin set for that number).
   */
  products: async (tier?: string, phone?: string): Promise<Product[]> =>
    (await request<ApiProduct[]>(`/products${tierQuery(tier, phone)}`)).map(toProduct),

  categories: async (tier?: string, phone?: string): Promise<Category[]> =>
    (await request<ApiCategory[]>(`/products/categories${tierQuery(tier, phone)}`)).map(
      toCategory,
    ),

  /** Every category with its visibility switches, for the admin screens. */
  adminCategories: async (): Promise<Category[]> => {
    await ensureAdminSession();
    return (await request<ApiCategory[]>("/admin/categories")).map(toCategory);
  },

  saveCategory: async (category: Category): Promise<Category> =>
    toCategory(
      await request<ApiCategory>(`/admin/categories/${encodeURIComponent(category.slug)}`, {
        method: "PUT",
        body: JSON.stringify({
          name_ar: category.name.ar,
          name_en: category.name.en,
          active: category.active,
          image: category.image ?? "",
          order: category.order,
          visible_to_retail: category.visibleToRetail ?? true,
          visible_to_half: category.visibleToHalf ?? true,
          visible_to_wholesale: category.visibleToWholesale ?? true,
        }),
      }),
    ),

  deleteCategory: async (slug: string): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/categories/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
  },

  /** The tier the admin gave this phone number. Guests get retail. */
  customerTier: async (phone: string): Promise<string> =>
    (
      await request<{ tier: string }>(
        `/customers/tier?phone=${encodeURIComponent(phone)}`,
      )
    ).tier,

  createOrder: async (input: CreateOrderInput): Promise<Order> =>
    toOrder(
      await request<ApiOrder>("/orders", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    ),

  myOrders: async (): Promise<Order[]> => (await request<ApiOrder[]>("/orders")).map(toOrder),

  adminOrders: async (): Promise<Order[]> =>
    (await request<ApiOrder[]>("/admin/orders")).map(toOrder),

  /** Sends the order PDF file to the store owner on WhatsApp. */
  sendOrderWhatsAppPdf: (
    no: string,
    input: { fileName: string; pdfBase64: string; message?: string },
  ): Promise<{ sent: boolean; configured: boolean; error?: string }> =>
    request<{ sent: boolean; configured: boolean; error?: string }>(
      `/orders/${encodeURIComponent(no)}/whatsapp`,
      {
        method: "POST",
        body: JSON.stringify({
          pdf_base64: input.pdfBase64,
          file_name: input.fileName,
          message: input.message,
        }),
      },
    ),

  setOrderStatus: async (no: string, status: OrderStatus): Promise<Order> =>
    toOrder(
      await request<ApiOrder>(`/admin/orders/${encodeURIComponent(no)}/status`, {
        method: "POST",
        body: JSON.stringify({ status }),
      }),
    ),

  login: (email: string, password: string) =>
    request<{ success: boolean; user: ApiUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (email: string, password: string, fullName: string, phone?: string) =>
    request<{ success: boolean; user: ApiUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, full_name: fullName, phone }),
    }),

  logout: () => {
    adminSession = null;
    return request<{ success: boolean }>("/auth/logout", { method: "POST" });
  },

  me: () => request<{ success: boolean; user: ApiUser }>("/auth/me"),

  branding: (): Promise<StoreBranding> => request<StoreBranding>("/settings"),

  rate: (): Promise<{ usdToSyp: number; source: string; updatedAt: string }> =>
    request<{ usdToSyp: number; source: string; updatedAt: string }>("/rate"),

  saveBranding: (input: {
    storeName: string;
    logoUrl: string | null;
    whatsapp?: string | undefined;
  }): Promise<StoreBranding> =>
    request<StoreBranding>("/admin/settings", {
      method: "PUT",
      body: JSON.stringify({
        store_name: input.storeName,
        logo_url: input.logoUrl,
        ...(input.whatsapp === undefined ? {} : { whatsapp: input.whatsapp }),
      }),
    }),

  media: async (): Promise<MediaLibrary> => {
    await ensureAdminSession();
    const data = await request<{ items: ApiMedia[]; quota: ApiMediaQuota }>("/admin/media");
    return { items: data.items.map(toMedia), quota: data.quota };
  },

  uploadMedia: async (files: File[]): Promise<MediaItem[]> => {
    await ensureAdminSession();
    const form = new FormData();
    for (const file of files) form.append("file", file, file.name);
    const data = await request<{ items: ApiMedia[] }>("/admin/media/upload", {
      method: "POST",
      body: form,
    });
    return data.items.map(toMedia);
  },

  deleteMedia: async (id: string) => {
    await ensureAdminSession();
    return request<{ items: ApiMedia[] }>(`/admin/media/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
  adminCustomers: (): Promise<ApiUser[]> => request<ApiUser[]>("/admin/customers"),

  notifications: async (): Promise<{ items: NotificationItem[]; unread: number }> => {
    await ensureAdminSession();
    return request<{ items: NotificationItem[]; unread: number }>("/admin/notifications");
  },

  notificationSummary: async (): Promise<NotificationSummary> => {
    await ensureAdminSession();
    return request<NotificationSummary>("/admin/notifications/summary");
  },

  /** No ids marks every notification read. */
  markNotificationsRead: async (ids?: string[]): Promise<NotificationSummary> => {
    await ensureAdminSession();
    return request<NotificationSummary>("/admin/notifications/read", {
      method: "POST",
      body: JSON.stringify({ ids: ids ?? [] }),
    });
  },

  activity: async (): Promise<ActivityEntry[]> => {
    await ensureAdminSession();
    return request<ActivityEntry[]>("/admin/activity");
  },

  logActivity: async (entry: Omit<ActivityEntry, "id" | "at">): Promise<ActivityEntry> => {
    await ensureAdminSession();
    return request<ActivityEntry>("/admin/activity", {
      method: "POST",
      body: JSON.stringify({
        actor: entry.actor,
        kind: entry.kind,
        action_ar: entry.action.ar,
        action_en: entry.action.en,
        target_ar: entry.target.ar,
        target_en: entry.target.en,
      }),
    });
  },

  /** Every phone number the admin gave a customer type. */
  customerTiers: (): Promise<{ phone: string; tier: string }[]> =>
    request<{ phone: string; tier: string }[]>("/admin/customers/tiers"),

  setCustomerTier: (phone: string, tier: string): Promise<{ phone: string; tier: string }> =>
    request<{ phone: string; tier: string }>("/admin/customers/tiers", {
      method: "POST",
      body: JSON.stringify({ phone, tier }),
    }),

  /** The signed-in customer's own merchant application and current type. */
  merchantApplication: (phone: string): Promise<MerchantApplicationState> =>
    request<MerchantApplicationState>(
      `/customers/merchant-application?phone=${encodeURIComponent(phone)}`,
    ),

  applyMerchant: (input: MerchantApplicationInput): Promise<MerchantApplicationState> =>
    request<MerchantApplicationState>("/customers/merchant-application", {
      method: "POST",
      body: JSON.stringify({
        phone: input.phone,
        full_name: input.fullName,
        store_name: input.storeName,
        business_type: input.businessType,
        city: input.city,
        expected_quantity: input.expectedQuantity,
        whatsapp: input.whatsapp ?? "",
        note: input.note ?? "",
      }),
    }),

  adminMerchantApplications: async (): Promise<MerchantApplication[]> => {
    await ensureAdminSession();
    return request<MerchantApplication[]>("/admin/customers/applications");
  },

  rejectMerchantApplication: async (id: string, reason: string): Promise<MerchantApplication> => {
    await ensureAdminSession();
    return request<MerchantApplication>(
      `/admin/customers/applications/${encodeURIComponent(id)}/reject`,
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      },
    );
  },

  /* ---------- marketers ---------- */
  applyMarketer: (input: MarketerApplyInput): Promise<MarketerMe> =>
    request<MarketerMe>("/marketers/apply", {
      method: "POST",
      body: JSON.stringify({
        full_name: input.fullName,
        phone: input.phone,
        password: input.password,
        instagram: input.instagram ?? "",
        whatsapp: input.whatsapp ?? "",
        note: input.note ?? "",
      }),
    }),

  loginMarketer: (phone: string, password: string): Promise<MarketerMe> =>
    request<MarketerMe>("/marketers/login", {
      method: "POST",
      body: JSON.stringify({ phone, password }),
    }),

  lookupCoupon: (code: string): Promise<{ code: string; customerDiscountPct: number }> =>
    request<{ code: string; customerDiscountPct: number }>(
      `/marketers/code/${encodeURIComponent(code)}`,
    ),

  marketerMe: (): Promise<MarketerMe> => request<MarketerMe>("/marketers/me"),

  adminMarketers: async (): Promise<MarketerAdminRow[]> => {
    await ensureAdminSession();
    return request<MarketerAdminRow[]>("/admin/marketers");
  },

  marketerDetail: async (id: string): Promise<MarketerAdminDetail> => {
    await ensureAdminSession();
    return request<MarketerAdminDetail>(`/admin/marketers/${encodeURIComponent(id)}`);
  },

  marketerDefaults: async (): Promise<MarketerDefaults> => {
    await ensureAdminSession();
    return request<MarketerDefaults>("/admin/marketers/defaults");
  },

  saveMarketerDefaults: async (input: MarketerDefaults): Promise<MarketerDefaults> => {
    await ensureAdminSession();
    return request<MarketerDefaults>("/admin/marketers/defaults", {
      method: "PUT",
      body: JSON.stringify({
        customer_discount_pct: input.customerDiscountPct,
        commission_pct: input.commissionPct,
      }),
    });
  },

  approveMarketer: async (
    id: string,
    input: { code: string; customerDiscountPct: number; commissionPct: number },
  ): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/marketers/${encodeURIComponent(id)}/approve`, {
      method: "POST",
      body: JSON.stringify({
        code: input.code,
        customer_discount_pct: input.customerDiscountPct,
        commission_pct: input.commissionPct,
      }),
    });
  },

  updateMarketer: async (
    id: string,
    input: { code: string; customerDiscountPct: number; commissionPct: number },
  ): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/marketers/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({
        code: input.code,
        customer_discount_pct: input.customerDiscountPct,
        commission_pct: input.commissionPct,
      }),
    });
  },

  rejectMarketer: async (id: string): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/marketers/${encodeURIComponent(id)}/reject`, {
      method: "POST",
    });
  },

  setMarketerStatus: async (id: string, status: "active" | "suspended"): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/marketers/${encodeURIComponent(id)}/status`, {
      method: "POST",
      body: JSON.stringify({ status }),
    });
  },

  payMarketerCommissions: async (id: string, orders: string[]): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/marketers/${encodeURIComponent(id)}/commissions/pay`, {
      method: "POST",
      body: JSON.stringify({ orders }),
    });
  },

  deleteProduct: async (id: string): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/products/${encodeURIComponent(id)}`, { method: "DELETE" });
  },

  saveProduct: async (product: Product): Promise<Product> => {
    const isSaved = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      product.id,
    );
    const path = isSaved ? `/products/${encodeURIComponent(product.id)}` : "/products";
    return toProduct(
      await request<ApiProduct>(path, {
        method: isSaved ? "PUT" : "POST",
        body: JSON.stringify(productPayload(product)),
      }),
    );
  },
};
