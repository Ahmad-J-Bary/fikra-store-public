import { useCallback, useEffect, useRef, useState } from "react";
import type { Currency, PriceTier } from "@/shared/lib/mock";
import { HERO_BANNERS, STORE, setDemoUsdToSyp, setUsdToSyp } from "@/shared/lib/store-config";
import { api, type MerchantApplication, type NotificationItem } from "@/shared/lib/api";
import { translate } from "@/shared/lib/i18n";
import { DEFAULT_THEME } from "@/shared/lib/app-types";
import { paletteColors } from "@/shared/lib/palettes";
import { formatDate, formatMoney } from "@/shared/lib/format";
import { STORAGE_KEY, loadPersisted, loadPlacedOrders } from "./persistence";
import type { DeviceWidth, MediaQuota, PersistedState, StoreSettings, Theme } from "./model";
import { initialState } from "./model";
import { phoneDigits } from "@/shared/lib/phone";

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
  const lastPersistedRef = useRef<string | null>(null);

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
            colors: {
              ...paletteColors(storedTheme.palette, storedTheme.mode),
              ...(storedTheme.colors ?? {}),
            },
            colorsLight:
              storedTheme.colorsLight ??
              (storedTheme.mode === "light"
                ? { ...paletteColors(storedTheme.palette, "light"), ...(storedTheme.colors ?? {}) }
                : paletteColors(storedTheme.palette, "light")),
            colorsDark:
              storedTheme.colorsDark ??
              (storedTheme.mode === "dark"
                ? { ...paletteColors(storedTheme.palette, "dark"), ...(storedTheme.colors ?? {}) }
                : paletteColors(storedTheme.palette, "dark")),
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
    const serialized = JSON.stringify(state);
    lastPersistedRef.current = serialized;
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      /* storage may be full or blocked — the prototype keeps working in memory */
    }
  }, [state, hydrated]);

  // Keep this tab in sync when another tab changes the shared state (e.g. admin
  // editing theme colors in one tab reflects in the customer view in another).
  useEffect(() => {
    const handler = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      // Ignore writes that originated from this tab.
      if (event.newValue === lastPersistedRef.current) return;
      lastPersistedRef.current = event.newValue;
      try {
        const stored = JSON.parse(event.newValue) as Partial<PersistedState>;
        setState((prev) => ({
          ...prev,
          ...stored,
          lang: "ar" as const,
          products: prev.products,
          customers: prev.customers,
          media: prev.media,
          activity: prev.activity,
          orders: prev.orders,
          cart: prev.cart,
          theme: stored.theme ?? prev.theme,
          settings: { ...prev.settings, ...(stored.settings ?? {}) },
          categories: stored.categories ?? prev.categories,
          banners: stored.banners && stored.banners.length > 0 ? stored.banners : prev.banners,
        }));
      } catch {
        /* ignore malformed storage */
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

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
    const baseFavicon = "/favicon.png";
    const href = state.settings.logo || baseFavicon;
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
  }, [state.settings.logo, state.theme.palette, state.theme.mode]);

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
