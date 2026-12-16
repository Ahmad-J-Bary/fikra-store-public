import { api } from "@/lib/api";
import type { NotificationItem, MerchantApplication } from "@/lib/api";
import type { ActivityEntry, Availability, Banner, Category, MediaItem, Product, PriceTier, ProductStatus } from "@/lib/mock";
import { STORAGE_KEY, uid } from "./persistence";
import { phoneDigits } from "@/lib/phone";
import { initialState, type DeviceWidth, type MediaQuota, type PersistedState, type SectionKey } from "./model";
import type { AppContextValue } from "./app-context";

export function useAdminActions({
  state,
  setState,
  patch,
  persistProduct,
  patchProduct,
  logActivity,
  mediaQuota,
  refreshMedia,
  uploadMedia,
  deleteMedia,
  notifications,
  notificationsUnread,
  refreshNotifications,
  markNotificationsRead,
  reloadAdminOrders,
  merchantApplications,
  rejectMerchantApplication,
  setMerchantApplications,
  setDevice,
}: {
  state: PersistedState;
  setState: React.Dispatch<React.SetStateAction<PersistedState>>;
  patch: (next: Partial<PersistedState>) => void;
  persistProduct: (product: Product) => Promise<Product>;
  patchProduct: (id: string, patch: Partial<Product>) => void;
  logActivity: (entry: Omit<ActivityEntry, "id" | "at">) => void;
  mediaQuota: MediaQuota;
  refreshMedia: () => Promise<void>;
  uploadMedia: (files: File[]) => Promise<MediaItem[]>;
  deleteMedia: (id: string) => Promise<void>;
  notifications: NotificationItem[];
  notificationsUnread: number;
  refreshNotifications: () => Promise<void>;
  markNotificationsRead: (ids?: string[]) => Promise<void>;
  reloadAdminOrders: () => Promise<void>;
  merchantApplications: MerchantApplication[];
  rejectMerchantApplication: (id: string, reason: string) => Promise<void>;
  setMerchantApplications: React.Dispatch<React.SetStateAction<MerchantApplication[]>>;
  setDevice: (device: DeviceWidth) => void;
}): Pick<AppContextValue, "setCustomerTier" | "deleteProduct" | "duplicateProduct" | "setAvailability" | "setProductCategory" | "setProductStatus" | "toggleFeatured" | "setProductPrice" | "saveCategory" | "deleteCategory" | "reorderCategories" | "moveCategory" | "moveBanner" | "toggleBanner" | "saveBanner" | "deleteBanner" | "setSection" | "resetDemo" | "saveProduct" | "logActivity" | "notifications" | "notificationsUnread" | "refreshNotifications" | "markNotificationsRead" | "reloadAdminOrders" | "merchantApplications" | "rejectMerchantApplication" | "mediaQuota" | "refreshMedia" | "uploadMedia" | "deleteMedia"> {
  void state; void setMerchantApplications;
  return {
      setCustomerTier: (phone, tier) => {
        setState((prev) => {
          const next = { ...prev, priceTiers: { ...prev.priceTiers, [phoneDigits(phone)]: tier } };
          // An approved merchant with no order must appear in the customers
          // table at once. Add the row now; the reload below replaces its id
          // with the real customer id from the API.
          const digits = phone.replace(/\D/g, "");
          const application = merchantApplications.find(
            (item) => item.phone.replace(/\D/g, "") === digits,
          );
          const exists = prev.customers.some(
            (customer) => customer.phone.replace(/\D/g, "") === digits,
          );
          if (application && !exists && (tier === "half" || tier === "wholesale")) {
            next.customers = [
              {
                id: `cus-${digits}`,
                name: application.fullName || application.storeName || digits,
                phone: application.phone,
                priceTier: tier,
                createdAt: application.createdAt,
                addresses: [],
              },
              ...prev.customers,
            ];
          }
          return next;
        });
        // The phone number is the key the storefront reads, so the type reaches any browser.
        // A pending merchant application becomes approved on the server at the same time,
        // and the server adds the customer row when the phone has no order yet.
        return api
          .setCustomerTier(phone, tier)
          .then(() => reloadAdminOrders())
          .then(() => api.adminMerchantApplications())
          .then((applications) => setMerchantApplications(applications))
          .catch(() => {
            /* API offline: the local tier stays visible */
          });
      },
      deleteProduct: async (id) => {
        await api.deleteProduct(id);
        setState((prev) => ({
          ...prev,
          products: prev.products.filter((p) => p.id !== id),
          cart: prev.cart.filter((l) => l.productId !== id),
          favorites: prev.favorites.filter((f) => f !== id),
        }));
      },
      duplicateProduct: (id) =>
        setState((prev) => {
          const original = prev.products.find((p) => p.id === id);
          if (!original) return prev;
          const copy: Product = {
            ...original,
            id: uid("p"),
            slug: `${original.slug}-copy`,
            name: { ar: `${original.name.ar} (نسخة)`, en: `${original.name.en} (copy)` },
            status: "draft",
            featured: false,
            isNew: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          return { ...prev, products: [copy, ...prev.products] };
        }),
      setAvailability: (id, availability) => patchProduct(id, { availability }),
      setProductCategory: (id, category) => patchProduct(id, { category }),
      setProductStatus: (id, status) => patchProduct(id, { status }),
      toggleFeatured: (id) => {
        const current = state.products.find((p) => p.id === id);
        if (current) patchProduct(id, { featured: !current.featured });
      },
      setProductPrice: (id, priceUsd) => {
        patchProduct(id, { priceUsd });
        logActivity({
          actor: "You",
          action: { ar: "غيّر سعر منتج", en: "Changed a product price" },
          target: { ar: id, en: id },
          kind: "price",
        });
      },
      saveCategory: async (category) => {
        // The API owns the category, so the switches reach every browser.
        const saved = await api.saveCategory(category);
        setState((prev) => {
          const exists = prev.categories.some((c) => c.slug === saved.slug);
          return {
            ...prev,
            categories: exists
              ? prev.categories.map((c) => (c.slug === saved.slug ? saved : c))
              : [...prev.categories, saved],
          };
        });
      },
      // Same here: the API deletes the category and clears it from its products.,
      deleteCategory: async (slug) => {
        await api.deleteCategory(slug);
        setState((prev) => ({
          ...prev,
          categories: prev.categories.filter((c) => c.slug !== slug),
          products: prev.products.map((p) => (p.category === slug ? { ...p, category: "" } : p)),
        }));
      },
      reorderCategories: (slugs) =>
        setState((prev) => ({
          ...prev,
          categories: prev.categories.map((category) => {
            const index = slugs.indexOf(category.slug);
            return index === -1 ? category : { ...category, order: index };
          }),
        })),
      moveCategory: (slug, direction) =>
        setState((prev) => {
          const sorted = [...prev.categories].sort((a, b) => a.order - b.order);
          const index = sorted.findIndex((c) => c.slug === slug);
          const swapWith = index + direction;
          if (index < 0 || swapWith < 0 || swapWith >= sorted.length) return prev;
          const a = sorted[index];
          const b = sorted[swapWith];
          if (!a || !b) return prev;
          return {
            ...prev,
            categories: prev.categories.map((c) =>
              c.slug === a.slug
                ? { ...c, order: b.order }
                : c.slug === b.slug
                  ? { ...c, order: a.order }
                  : c,
            ),
          };
        }),
      moveBanner: (id, direction) =>
        setState((prev) => {
          const index = prev.banners.findIndex((b) => b.id === id);
          const swapWith = index + direction;
          if (index < 0 || swapWith < 0 || swapWith >= prev.banners.length) return prev;
          const next = [...prev.banners];
          const a = next[index];
          const b = next[swapWith];
          if (!a || !b) return prev;
          next[index] = b;
          next[swapWith] = a;
          return { ...prev, banners: next };
        }),
      toggleBanner: (id) =>
        setState((prev) => ({
          ...prev,
          banners: prev.banners.map((b) => (b.id === id ? { ...b, active: !b.active } : b)),
        })),
      saveBanner: (banner) =>
        setState((prev) => {
          const exists = prev.banners.some((b) => b.id === banner.id);
          return {
            ...prev,
            banners: exists
              ? prev.banners.map((b) => (b.id === banner.id ? banner : b))
              : [...prev.banners, banner],
          };
        }),
      deleteBanner: (id) =>
        setState((prev) => ({
          ...prev,
          banners: prev.banners.filter((b) => b.id !== id),
        })),
      setSection: (key, value2) =>
        setState((prev) => ({ ...prev, sections: { ...prev.sections, [key]: value2 } })),
      resetDemo: () => {
        if (typeof window !== "undefined") window.localStorage.removeItem(STORAGE_KEY);
        setState(initialState);
        setDevice(null);
      },
    saveProduct: persistProduct,
    logActivity,
    notifications,
    notificationsUnread,
    refreshNotifications,
    markNotificationsRead,
    reloadAdminOrders,
    merchantApplications,
    rejectMerchantApplication,
    mediaQuota,
    refreshMedia,
    uploadMedia,
    deleteMedia,
  };
}
