import { useCallback, useEffect } from "react";
import type { ActivityEntry, Product } from "@/shared/lib/mock";
import { api, type ApiUser, type MerchantApplication, type NotificationItem } from "@/shared/lib/api";
import { customersFromOrders, uid } from "./persistence";
import { phoneDigits } from "@/shared/lib/phone";
import type { PriceTier } from "@/shared/lib/mock";
import type { MediaQuota, PersistedState } from "./model";

export function useAdminData({
  state,
  setState,
  notifications,
  setNotifications,
  setNotificationsUnread,
  merchantApplications,
  setMerchantApplications,
  mediaQuota,
  setMediaQuota,
}: {
  state: PersistedState;
  setState: React.Dispatch<React.SetStateAction<PersistedState>>;
  notifications: NotificationItem[];
  setNotifications: React.Dispatch<React.SetStateAction<NotificationItem[]>>;
  setNotificationsUnread: React.Dispatch<React.SetStateAction<number>>;
  merchantApplications: MerchantApplication[];
  setMerchantApplications: React.Dispatch<React.SetStateAction<MerchantApplication[]>>;
  mediaQuota: MediaQuota;
  setMediaQuota: React.Dispatch<React.SetStateAction<MediaQuota>>;
}) {
  // The media library lives on the API. Only admins may read it.
  const refreshMedia = useCallback(async () => {
    const library = await api.media();
    setState((prev) => ({ ...prev, media: library.items }));
    setMediaQuota(library.quota);
  }, []);

  const uploadMedia = useCallback(
    async (files: File[]) => {
      const created = await api.uploadMedia(files);
      setState((prev) => ({
        ...prev,
        media: [
          ...created,
          ...prev.media.filter((item) => !created.some((entry) => entry.id === item.id)),
        ],
      }));
      void refreshMedia().catch(() => {
        /* quota can refresh after the preview is already shown */
      });
      return created;
    },
    [refreshMedia],
  );

  const deleteMedia = useCallback(
    async (id: string) => {
      await api.deleteMedia(id);
      await refreshMedia();
    },
    [refreshMedia],
  );

  useEffect(() => {
    if (state.role !== "admin") return;
    refreshMedia().catch(() => {
      /* not signed in or API offline */
    });
  }, [state.role, refreshMedia]);

  // Orders and customers come from the API. This can run again on a timer, so a
  // new order shows up without reloading the whole admin page.
  const reloadAdminOrders = useCallback(async () => {
    const [orders, users, phoneTiers, applications] = await Promise.all([
      api.adminOrders(),
      api.adminCustomers().catch(() => [] as ApiUser[]),
      api.customerTiers().catch(() => [] as { phone: string; tier: string }[]),
      api.adminMerchantApplications().catch(() => [] as MerchantApplication[]),
    ]);
    setMerchantApplications(applications);
    setState((prev) => {
      const priceTiers: Record<string, PriceTier> = {};
      for (const [key, value] of Object.entries(prev.priceTiers)) {
        priceTiers[phoneDigits(key) || key] = value;
      }
      // Phones match by digits only. The same number arrives formatted
      // (`+963 900 000 444`) on an order and as bare digits on a merchant
      // record, so keying by the raw string made a second retail row.
      const tiersByDigits = new Map<string, PriceTier>();
      for (const entry of phoneTiers) {
        if (!entry.phone) continue;
        const digits = phoneDigits(entry.phone);
        tiersByDigits.set(digits, entry.tier as PriceTier);
        priceTiers[digits] = entry.tier as PriceTier;
      }
      for (const user of users) {
        if (!user.phone) continue;
        const digits = phoneDigits(user.phone);
        const tier = (user.priceTier as PriceTier) ?? "retail";
        if (!tiersByDigits.has(digits)) tiersByDigits.set(digits, tier);
        priceTiers[digits] ??= tier;
      }
      // Registered customers carry their price tier. Merge them with the ones from orders.
      const byPhone = new Map(
        customersFromOrders(orders).map((customer) => [phoneDigits(customer.phone), customer]),
      );
      for (const user of users) {
        if (!user.phone) continue;
        const digits = phoneDigits(user.phone);
        const tier = tiersByDigits.get(digits) ?? "retail";
        const existing = byPhone.get(digits);
        byPhone.set(digits, {
          id: user.id,
          name: user.fullName || existing?.name || "",
          phone: user.phone,
          priceTier: tier,
          createdAt: user.createdAt ?? existing?.createdAt ?? new Date().toISOString(),
          addresses: existing?.addresses ?? [],
        });
      }
      for (const [digits, customer] of byPhone) {
        const tier = tiersByDigits.get(digits);
        if (tier) customer.priceTier = tier;
      }
      return { ...prev, orders, priceTiers, customers: [...byPhone.values()] };
    });
  }, []);

  const reloadActivity = useCallback(async () => {
    const entries = await api.activity();
    setState((prev) => ({ ...prev, activity: entries }));
  }, []);

  const refreshNotifications = useCallback(async () => {
    const data = await api.notifications();
    setNotifications(data.items);
    setNotificationsUnread(data.unread);
  }, []);

  const rejectMerchantApplication = useCallback(async (id: string, reason: string) => {
    const updated = await api.rejectMerchantApplication(id, reason);
    setMerchantApplications((prev) => prev.map((item) => (item.id === id ? updated : item)));
  }, []);

  const markNotificationsRead = useCallback(async (ids?: string[]) => {
    const summary = await api.markNotificationsRead(ids);
    setNotifications((prev) =>
      prev.map((item) => (!ids || ids.includes(item.id) ? { ...item, read: true } : item)),
    );
    setNotificationsUnread(summary.unread);
  }, []);

  useEffect(() => {
    if (state.role !== "admin") {
      setNotifications([]);
      setNotificationsUnread(0);
      return;
    }
    void reloadAdminOrders().catch(() => {
      /* not signed in or API offline */
    });
    void reloadActivity().catch(() => {
      /* not signed in or API offline */
    });
    void refreshNotifications().catch(() => {
      /* not signed in or API offline */
    });
    // Only the bell and the pages that ask for it re-render on each tick.
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      void refreshNotifications().catch(() => {});
    };
    const timer = window.setInterval(tick, 10_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [state.role, reloadAdminOrders, reloadActivity, refreshNotifications]);

  const logActivity = useCallback((entry: Omit<ActivityEntry, "id" | "at">) => {
    setState((prev) => ({
      ...prev,
      activity: [{ ...entry, id: uid("act"), at: new Date().toISOString() }, ...prev.activity],
    }));
    // The log lives in the database, so it survives a reload and a browser change.
    void api.logActivity(entry).catch(() => {
      /* API offline: the entry stays in this session only */
    });
  }, []);

  // The API owns the product record; the local list mirrors the answer.
  const persistProduct = useCallback(async (product: Product): Promise<Product> => {
    const now = new Date().toISOString();
    const saved = await api.saveProduct(product);
    setState((prev) => {
      const exists = prev.products.some((p) => p.id === product.id || p.id === saved.id);
      return {
        ...prev,
        products: exists
          ? prev.products.map((p) =>
              p.id === product.id || p.id === saved.id ? { ...saved, updatedAt: now } : p,
            )
          : [{ ...saved, updatedAt: now }, ...prev.products],
        activity: [
          {
            id: uid("act"),
            at: now,
            actor: "You",
            action: {
              ar: exists ? "عدّل منتجاً" : "أضاف منتجاً",
            },
            target: saved.name,
            kind: "product",
          },
          ...prev.activity,
        ],
      };
    });
    return saved;
  }, []);

  // An inline switch in the products table. The row changes at once, then the API takes it.
  // On a failed save the old row comes back, so the table never shows a value the API refused.
  const patchProduct = useCallback(
    (id: string, patch: Partial<Product>) => {
      const current = state.products.find((p) => p.id === id);
      if (!current) return;
      const next: Product = { ...current, ...patch };
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === id ? next : p)),
      }));
      void persistProduct(next).catch(() => {
        setState((prev) => ({
          ...prev,
          products: prev.products.map((p) => (p.id === id ? current : p)),
        }));
      });
    },
    [state.products, persistProduct],
  );

  return {
    mediaQuota,
    refreshMedia,
    uploadMedia,
    deleteMedia,
    reloadAdminOrders,
    reloadActivity,
    refreshNotifications,
    rejectMerchantApplication,
    markNotificationsRead,
    logActivity,
    persistProduct,
    patchProduct,
  };
}
