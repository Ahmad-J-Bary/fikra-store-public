import { createContext, useContext } from "react";
import type {
  Address,
  Banner,
  Category,
  Currency,
  MediaItem,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductStatus,
  Availability,
  PriceTier,
  Customer,
} from "@/shared/lib/mock";
import type { MarketerMe, NotificationItem, MerchantApplication } from "@/shared/lib/api";
import type {
  CartDetail,
  DeviceWidth,
  MediaQuota,
  PersistedState,
  Role,
  SectionKey,
  StoreSettings,
  StoreStatus,
  Theme,
} from "./model";

export interface AppContextValue extends PersistedState {
  dir: "rtl" | "ltr";
  isRtl: boolean;
  /** True after the saved session is restored from the browser. */
  hydrated: boolean;
  device: DeviceWidth;
  canOrder: boolean;
  cartDetails: CartDetail[];
  cartCount: number;
  cartTotalUsd: number;
  cartHasSoldOut: boolean;
  /** True after the catalog request has finished, even when it failed. */
  catalogReady: boolean;
  /** Reload products and categories from the API. */
  reloadCatalog: () => Promise<void>;
  /** The discount code applied to this cart, with the percent the API gave. */
  coupon: { code: string; pct: number } | null;
  /** The coupon discount in USD on the current cart. */
  couponDiscountUsd: number;
  /** What the customer pays after the coupon discount. */
  cartGrandTotalUsd: number;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => void;
  /** Wholesale tier of the signed-in customer. Guests always get retail. */
  customerTier: PriceTier;
  /** True after the session cookie has been checked for marketer or merchant status. */
  sessionChecked: boolean;
  /** True when the current cookie belongs to a marketer account. */
  marketerSignedIn: boolean;
  /** Loaded marketer profile while a marketer cookie is present. */
  marketerMe: MarketerMe | null;
  /** True when this customer is a merchant or has a pending merchant application. */
  blocksMarketerJoin: boolean;
  refreshProgramSession: () => Promise<void>;
  t: (key: string, vars?: Record<string, string | number>) => string;
  money: (usd: number, currency?: Currency) => string;
  date: (iso: string, withTime?: boolean) => string;
  activeProducts: Product[];
  /** Categories the signed-in customer may see. Hidden ones are left out for their tier. */
  storeCategories: Category[];
  categoryName: (slug: string) => string;
  productById: (id: string) => Product | undefined;
  cartQty: (productId: string, colorId?: string | null) => number;
  setRole: (role: Role) => void;
  setCurrency: (currency: Currency) => void;
  setCheckoutCurrency: (currency: Currency) => void;
  setStoreStatus: (status: StoreStatus) => void;
  setDevice: (device: DeviceWidth) => void;
  setTwoStep: (on: boolean) => void;
  /** Saved store colours and palette. Appearance editing uses this, not the live surface mode. */
  storeTheme: Theme;
  setTheme: (patch: Partial<Theme>) => void;
  setThemeColors: (patch: Partial<Theme["colors"]>) => void;
  toggleMode: () => void;
  toggleCustomerMode: () => void;
  toggleAdminMode: () => void;
  resetTheme: () => void;
  saveSettings: (patch: Partial<StoreSettings>) => void;
  signInCustomer: (input: { name: string; phone: string; email?: string }) => void;
  /** Apply POST /customers/profile response to the signed-in customer. */
  applyCustomerProfile: (user: {
    email: string;
    fullName: string;
    phone: string;
    displayCurrency?: string;
  }) => void;
  signOut: () => void;
  signInAdmin: () => void;
  addToCart: (productId: string, qty?: number, colorId?: string | null) => void;
  setQty: (productId: string, qty: number, colorId?: string | null) => void;
  removeLine: (productId: string, colorId?: string | null) => void;
  clearCart: () => void;
  setCartNote: (note: string) => void;
  setCustomerTier: (phone: string, tier: PriceTier) => Promise<void>;
  toggleFavorite: (productId: string) => void;
  setDeliveryAddress: (input: { city: string; address: string }) => void;
  addAddress: (address: Omit<Address, "id">) => void;
  updateAddress: (address: Address) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  placeOrder: (input: {
    name: string;
    phone: string;
    city: string;
    address: string;
    note: string;
    discountCode?: string | undefined;
    expectedTotal?: number | undefined;
    currency?: Currency | undefined;
  }) => Promise<Order>;
  updateOrderStatus: (no: string, status: OrderStatus, note?: string) => Promise<void>;
  setPayment: (no: string, status: PaymentStatus, currency?: Currency) => Promise<void>;
  setInternalNotes: (no: string, notes: string) => void;
  saveProduct: (product: Product) => Promise<Product>;
  mediaQuota: MediaQuota;
  refreshMedia: () => Promise<void>;
  uploadMedia: (files: File[]) => Promise<MediaItem[]>;
  deleteMedia: (id: string) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  duplicateProduct: (id: string) => void;
  setAvailability: (id: string, availability: Availability) => void;
  /** "" leaves the product with no category. */
  setProductCategory: (id: string, category: string) => void;
  setProductStatus: (id: string, status: ProductStatus) => void;
  toggleFeatured: (id: string) => void;
  setProductPrice: (id: string, priceUsd: number) => void;
  saveCategory: (category: Category) => Promise<void>;
  deleteCategory: (slug: string) => Promise<void>;
  moveCategory: (slug: string, direction: -1 | 1) => void;
  reorderCategories: (slugs: string[]) => Promise<void>;
  moveBanner: (id: string, direction: -1 | 1) => void;
  toggleBanner: (id: string) => void;
  saveBanner: (banner: Banner) => void;
  deleteBanner: (id: string) => void;
  setSection: (key: SectionKey, value: boolean) => void;
  /** Bell items. They live in the API, so a read item stays read after a reload. */
  notifications: NotificationItem[];
  notificationsUnread: number;
  refreshNotifications: () => Promise<void>;
  markNotificationsRead: (ids?: string[]) => Promise<void>;
  /** Reload orders and customers from the API without reloading the page. */
  reloadAdminOrders: () => Promise<void>;
  /** True after the signed-in shopper's orders have been read from the API. */
  customerOrdersReady: boolean;
  /** Reload the signed-in shopper's orders from the API. */
  reloadCustomerOrders: () => Promise<void>;
  /** Customer requests to join as merchants, newest pending first. */
  merchantApplications: MerchantApplication[];
  rejectMerchantApplication: (id: string, reason: string) => Promise<void>;
  resetDemo: () => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
