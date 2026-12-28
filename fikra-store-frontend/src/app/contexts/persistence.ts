import type { Category, Currency, Customer, Order } from "@/shared/lib/mock";
import { phoneDigits } from "@/shared/lib/phone";
import type { CartLine, PersistedState } from "./model";

export const STORAGE_KEY = "fikra-proto-v1";
/** Cart lives on its own key so a full snapshot that cannot be saved never drops it. */
export const CART_KEY = "fikra-cart-v1";
const PLACED_ORDERS_KEY = "fikra-placed-orders-v1";
export const CUSTOMER_MODE_KEY = "fikra-customer-mode";
export const ADMIN_MODE_KEY = "fikra-admin-mode";

export function readStoredMode(key: string): "light" | "dark" | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(key);
    return value === "dark" || value === "light" ? value : null;
  } catch {
    return null;
  }
}

export function writeStoredMode(key: string, mode: "light" | "dark") {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, mode);
  } catch {
    /* storage may be full or blocked */
  }
}

/** Orders placed from this browser stay readable after a reload. */
export function loadPlacedOrders(): Order[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PLACED_ORDERS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as Order[]) : [];
  } catch {
    return [];
  }
}

export function persistPlacedOrder(order: Order) {
  if (typeof window === "undefined") return;
  try {
    const rest = loadPlacedOrders().filter((item) => item.no !== order.no);
    window.localStorage.setItem(PLACED_ORDERS_KEY, JSON.stringify([order, ...rest].slice(0, 30)));
  } catch {
    /* storage may be full or blocked */
  }
}

/** Replace the browser cache with the live customer orders from the API. */
export function persistPlacedOrders(orders: Order[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PLACED_ORDERS_KEY, JSON.stringify(orders.slice(0, 30)));
  } catch {
    /* storage may be full or blocked */
  }
}

export function loadPersisted(): Partial<PersistedState> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<PersistedState>) : {};
  } catch {
    return {};
  }
}

export interface SavedCart {
  cart: CartLine[];
  cartNote: string;
  coupon: { code: string; pct: number } | null;
  checkoutCurrency: Currency | null;
}

/** Keep only well-formed cart lines from saved data. */
export function sanitizeCartLines(lines: unknown): CartLine[] | null {
  if (!Array.isArray(lines)) return null;
  const out: CartLine[] = [];
  for (const line of lines) {
    if (!line || typeof line !== "object") continue;
    const row = line as { productId?: unknown; colorId?: unknown; qty?: unknown };
    if (typeof row.productId !== "string" || !row.productId.trim()) continue;
    const qty =
      typeof row.qty === "number" && Number.isFinite(row.qty) && row.qty >= 1
        ? Math.floor(row.qty)
        : 1;
    const colorId =
      typeof row.colorId === "string" && row.colorId.trim() ? row.colorId.trim() : null;
    out.push({ productId: row.productId, colorId, qty });
  }
  return out;
}

function sanitizeCoupon(value: unknown): SavedCart["coupon"] {
  if (!value || typeof value !== "object") return null;
  const row = value as { code?: unknown; pct?: unknown };
  if (typeof row.code !== "string" || !row.code.trim()) return null;
  if (typeof row.pct !== "number" || !Number.isFinite(row.pct)) return null;
  return { code: row.code, pct: row.pct };
}

export function loadSavedCart(): Partial<SavedCart> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== "object") return null;
    const out: Partial<SavedCart> = {};
    const cart = sanitizeCartLines(parsed["cart"]);
    if (cart) out.cart = cart;
    if (typeof parsed["cartNote"] === "string") out.cartNote = parsed["cartNote"];
    if ("coupon" in parsed) out.coupon = sanitizeCoupon(parsed["coupon"]);
    if (parsed["checkoutCurrency"] === "SYP" || parsed["checkoutCurrency"] === "USD") {
      out.checkoutCurrency = parsed["checkoutCurrency"];
    } else if (parsed["checkoutCurrency"] === null) {
      out.checkoutCurrency = null;
    }
    return out;
  } catch {
    return null;
  }
}

export function saveCart(cart: SavedCart) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    /* storage may be full or blocked */
  }
}

/**
 * The API sends the base category list. Saved edits (name, order, image) win,
 * and categories added in the admin are kept after it.
 */
export function mergeCategories(fromApi: Category[], saved: Category[]): Category[] {
  // Keep the order already shown in this browser, including a category the API does not know.
  // API values still replace the saved copy of a category the database owns.
  if (saved.length === 0) return fromApi;
  const apiBySlug = new Map(fromApi.map((category) => [category.slug, category]));
  const ordered: Category[] = [];
  const used = new Set<string>();
  const savedSorted = [...saved].sort((a, b) => a.order - b.order);
  for (const category of savedSorted) {
    if (used.has(category.slug)) continue;
    used.add(category.slug);
    ordered.push(apiBySlug.get(category.slug) ?? category);
  }
  for (const category of fromApi) {
    if (used.has(category.slug)) continue;
    used.add(category.slug);
    ordered.push(category);
  }
  return ordered.map((category, order) => ({ ...category, order }));
}

let activitySeq = 0;
export const uid = (prefix = "id") => `${prefix}-${Date.now().toString(36)}-${(activitySeq += 1)}`;

export function customersFromOrders(orders: Order[]): Customer[] {
  const map = new Map<string, Customer>();
  for (const order of orders) {
    const digits = phoneDigits(order.customerPhone);
    if (map.has(digits)) continue;
    map.set(digits, {
      id: order.customerId ?? `cus-${digits}`,
      name: order.customerName,
      phone: order.customerPhone,
      priceTier: "retail",
      createdAt: order.createdAt,
      addresses:
        order.city || order.address
          ? [
              {
                id: `addr-${digits}`,
                label: "—",
                city: order.city,
                address: order.address,
              },
            ]
          : [],
    });
  }
  return [...map.values()];
}
