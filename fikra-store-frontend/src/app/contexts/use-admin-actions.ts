import { api } from "@/shared/lib/api";
import type { NotificationItem, MerchantApplication } from "@/shared/lib/api";
import type {
  ActivityEntry,
  Availability,
  Banner,
  Category,
  MediaItem,
  Product,
  PriceTier,
  ProductStatus,
} from "@/shared/lib/mock";
import { STORAGE_KEY, uid } from "./persistence";
import { phoneDigits } from "@/shared/lib/phone";
import {
  initialState,
  type DeviceWidth,
  type MediaQuota,
  type PersistedState,
  type SectionKey,
} from "./model";
import type { AppContextValue } from "./app-context";
import {
  createBanner,
  deleteBanner as deleteBannerRequest,
  reorderBanners,
  saveHomeSections,
  setBannerActive,
  updateBanner,
} from "@fikra/services/admin";
import type { BannerWrite } from "@fikra/types";
import { toast } from "sonner";

const bannerSaveTimers = new Map<string, number>();
let categoryReorderSeq = 0;

function toBannerWrite(banner: Banner): BannerWrite {
  const write: BannerWrite = {
    id: banner.id,
    titleKey: banner.titleKey,
    bodyKey: banner.bodyKey,
    hue: banner.hue,
    active: banner.active,
    href: banner.href || "/shop",
    image: banner.image ?? null,
  };
  if (banner.title) write.title = banner.title;
  if (banner.body) write.body = banner.body;
  return write;
}

function persistBanner(banner: Banner, exists: boolean) {
  const run = () => {
    const write = toBannerWrite(banner);
    const task = exists ? updateBanner(banner.id, write) : createBanner(write);
    void task.catch(() => {
      toast.error("تعذر حفظ الشريحة على الخادم");
    });
  };
  if (!exists || typeof window === "undefined") {
    run();
    return;
  }
  const previous = bannerSaveTimers.get(banner.id);
  if (previous) window.clearTimeout(previous);
  bannerSaveTimers.set(
    banner.id,
    window.setTimeout(() => {
      bannerSaveTimers.delete(banner.id);
      run();
    }, 350),
  );
}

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
}): Pick<
  AppContextValue,
  | "setCustomerTier"
  | "deleteProduct"
  | "duplicateProduct"
  | "setAvailability"
  | "setProductCategory"
  | "setProductStatus"
  | "toggleFeatured"
  | "setProductPrice"
  | "saveCategory"
  | "deleteCategory"
  | "reorderCategories"
  | "moveCategory"
  | "moveBanner"
  | "toggleBanner"
  | "saveBanner"
  | "deleteBanner"
  | "setSection"
  | "resetDemo"
  | "saveProduct"
  | "logActivity"
  | "notifications"
  | "notificationsUnread"
  | "refreshNotifications"
  | "markNotificationsRead"
  | "reloadAdminOrders"
  | "merchantApplications"
  | "rejectMerchantApplication"
  | "mediaQuota"
  | "refreshMedia"
  | "uploadMedia"
  | "deleteMedia"
> {
  return {
    setCustomerTier: (phone, tier) => {
      let previousTiers = {} as PersistedState["priceTiers"];
      let previousCustomers: PersistedState["customers"] = [];
      setState((prev) => {
        previousTiers = prev.priceTiers;
        previousCustomers = prev.customers;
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
        .catch((error: unknown) => {
          setState((prev) => ({
            ...prev,
            priceTiers: previousTiers,
            customers: previousCustomers,
          }));
          throw error;
        })
        .then(() => reloadAdminOrders())
        .then(() => api.adminMerchantApplications())
        .then((applications) => {
          setMerchantApplications(applications);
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
          name: { ar: `${original.name.ar} (نسخة)` },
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
        action: { ar: "غيّر سعر منتج" },
        target: { ar: id },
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
    reorderCategories: async (slugs) => {
      const seq = ++categoryReorderSeq;
      let previous = state.categories;
      setState((prev) => {
        previous = prev.categories;
        return {
          ...prev,
          categories: prev.categories.map((category) => {
            const index = slugs.indexOf(category.slug);
            return index === -1 ? category : { ...category, order: index };
          }),
        };
      });
      try {
        const saved = await api.reorderCategories(slugs);
        if (seq !== categoryReorderSeq) return;
        // Keep the order the admin just set, including a category the server did not return.
        const savedBySlug = new Map(saved.map((category) => [category.slug, category]));
        const previousBySlug = new Map(previous.map((category) => [category.slug, category]));
        const ordered: Category[] = [];
        const used = new Set<string>();
        for (const slug of slugs) {
          const category = savedBySlug.get(slug) ?? previousBySlug.get(slug);
          if (!category || used.has(slug)) continue;
          used.add(slug);
          ordered.push({ ...category, order: ordered.length });
        }
        for (const category of [...saved, ...previous]) {
          if (used.has(category.slug)) continue;
          used.add(category.slug);
          ordered.push({ ...category, order: ordered.length });
        }
        setState((prev) => ({ ...prev, categories: ordered }));
      } catch (error) {
        if (seq === categoryReorderSeq) {
          setState((prev) => ({ ...prev, categories: previous }));
        }
        throw error;
      }
    },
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
        void reorderBanners(next.map((banner) => banner.id)).catch(() => {
          toast.error("تعذر حفظ ترتيب الشرائح");
        });
        return { ...prev, banners: next };
      }),
    toggleBanner: (id) =>
      setState((prev) => {
        const current = prev.banners.find((banner) => banner.id === id);
        if (!current) return prev;
        const active = !current.active;
        void setBannerActive(id, active).catch(() => {
          toast.error("تعذر تحديث حالة الشريحة");
        });
        return {
          ...prev,
          banners: prev.banners.map((banner) =>
            banner.id === id ? { ...banner, active } : banner,
          ),
        };
      }),
    saveBanner: (banner) => {
      const exists = state.banners.some((item) => item.id === banner.id);
      persistBanner(banner, exists);
      setState((prev) => {
        const already = prev.banners.some((item) => item.id === banner.id);
        return {
          ...prev,
          banners: already
            ? prev.banners.map((item) => (item.id === banner.id ? banner : item))
            : [...prev.banners, banner],
        };
      });
    },
    deleteBanner: (id) => {
      void deleteBannerRequest(id).catch(() => {
        toast.error("تعذر حذف الشريحة");
      });
      setState((prev) => ({
        ...prev,
        banners: prev.banners.filter((b) => b.id !== id),
      }));
    },
    setSection: (key, value2) =>
      setState((prev) => {
        const sections = { ...prev.sections, [key]: value2 };
        void saveHomeSections(sections).catch(() => {
          toast.error("تعذر حفظ أقسام الصفحة الرئيسية");
        });
        return { ...prev, sections };
      }),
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
