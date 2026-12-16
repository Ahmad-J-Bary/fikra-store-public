import { useCallback, useEffect, useState } from "react";
import type { Currency, PriceTier } from "@/lib/mock";
import { HERO_BANNERS, STORE, setDemoUsdToSyp, setUsdToSyp } from "@/lib/store-config";
import { api, type MerchantApplication, type NotificationItem } from "@/lib/api";
import { translate } from "@/lib/i18n";
import { DEFAULT_THEME } from "@/lib/app-types";
import { formatDate, formatMoney } from "@/lib/format";
import { STORAGE_KEY, loadPersisted, loadPlacedOrders } from "./persistence";
import type { DeviceWidth, MediaQuota, PersistedState, StoreSettings, Theme } from "./model";
import { initialState } from "./model";
import { phoneDigits } from "@/lib/phone";

export function useBaseStore() {
  const [state, setState] = useState<PersistedState>(initialState);
  const [device, setDevice] = useState<DeviceWidth>(null);
  const [hydrated, setHydrated] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notificationsUnread, setNotificationsUnread] = useState(0);
  const [merchantApplications, setMerchantApplications] = useState<MerchantApplication[]>([]);
  const [mediaQuota, setMediaQuota] = useState<MediaQuota>({
    usedBytes: 0,
    totalBytes: 0,
    fileCount: 0,
  });

  useEffect(() => {
    const stored = loadPersisted();
    // Drop the obsolete 11250 rate that older saved sessions may carry.
    if (stored.settings?.manualRate === 11250) {
      delete (stored.settings as Partial<StoreSettings>).manualRate;
      if (stored.settings.rateMode === "manual") stored.settings.rateMode = "live";
    }
    // The old demo address was wrong. Saved sessions get the real one.
    if (stored.settings?.address?.includes("شارع الحمرا")) {
      stored.settings.address = STORE.address.ar;
    }
    const storedTheme = stored.theme;
    // Older saved sessions predate palettes/modes — start them on the new system.
    const theme: Theme =
      storedTheme?.palette && storedTheme?.mode
        ? {
            palette: storedTheme.palette,
            mode: storedTheme.mode,
            shape: storedTheme.shape === "square" ? "square" : "rounded",
            colors: { ...DEFAULT_THEME.colors, ...storedTheme.colors },
          }
        : DEFAULT_THEME;
    setState((prev) => ({
      ...prev,
      ...stored,
      // The store speaks Arabic only.
      lang: "ar" as const,
      theme,
      // Collections always come from the API, never from an old local snapshot.
      products: [],
      // Category edits (name, order, image) and custom categories live in the browser.
      categories: stored.categories ?? [],
      orders: loadPlacedOrders(),
      customers: [],
      media: [],
      activity: [],
      banners: stored.banners && stored.banners.length > 0 ? stored.banners : HERO_BANNERS,
      settings: { ...prev.settings, ...(stored.settings ?? {}) },
    }));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage may be full or blocked — the prototype keeps working in memory */
    }
  }, [state, hydrated]);

  const dir = "rtl" as const;

  useEffect(() => {
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
  }, []);

  // Branding lives on the API, so every visitor sees the same logo and tab icon.
  useEffect(() => {
    let cancelled = false;
    api
      .branding()
      .then((branding) => {
        if (cancelled) return;
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            storeName: branding.storeName || prev.settings.storeName,
            logo: branding.logoUrl,
            whatsapp: branding.whatsapp || prev.settings.whatsapp,
          },
        }));
      })
      .catch(() => {
        /* API offline: keep the saved local values */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Exchange rate comes from sp-today.com, unless the admin chose a manual rate.
  useEffect(() => {
    if (state.settings.rateMode === "manual") {
      setUsdToSyp(state.settings.manualRate);
      setDemoUsdToSyp(state.settings.manualRate);
      return;
    }
    let cancelled = false;
    api
      .rate()
      .then((data) => {
        if (cancelled) return;
        setUsdToSyp(data.usdToSyp);
        setDemoUsdToSyp(data.usdToSyp);
      })
      .catch(() => {
        /* API offline: keep the built-in rate */
      });
    return () => {
      cancelled = true;
    };
  }, [state.settings.rateMode, state.settings.manualRate]);

  // The tab icon is the store logo, so both change together.
  useEffect(() => {
    const href = state.settings.logo || "/favicon.png";
    for (const rel of ["icon", "apple-touch-icon"]) {
      let links = [...document.head.querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"]`)];
      if (!links.length) {
        const link = document.createElement("link");
        link.rel = rel;
        document.head.appendChild(link);
        links = [link];
      }
      for (const link of links) {
        link.removeAttribute("type");
        link.href = href;
      }
    }
  }, [state.settings.logo]);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(key, vars),
    [],
  );

  const money = useCallback(
    (usd: number, currency?: Currency) => formatMoney(usd, currency ?? state.currency, state.lang),
    [state.currency, state.lang],
  );

  const date = useCallback(
    (iso: string, withTime = false) => formatDate(iso, state.lang, withTime),
    [state.lang],
  );

  const patch = useCallback((next: Partial<PersistedState>) => {
    setState((prev) => ({ ...prev, ...next }));
  }, []);

  /** The customer type the admin set for this phone. Retail is the default. */
  const customerTier: PriceTier = state.customer
    ? (state.priceTiers[phoneDigits(state.customer.phone)] ?? "retail")
    : "retail";
  return {
    state,
    setState,
    device,
    setDevice,
    notifications,
    setNotifications,
    notificationsUnread,
    setNotificationsUnread,
    merchantApplications,
    setMerchantApplications,
    mediaQuota,
    setMediaQuota,
    t,
    money,
    date,
    patch,
    customerTier,
  };
}
