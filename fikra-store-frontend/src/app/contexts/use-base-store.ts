import { useCallback, useEffect, useRef, useState } from "react";
import type { Currency, PriceTier } from "@/shared/lib/mock";
import { HERO_BANNERS, STORE, setDemoUsdToSyp, setUsdToSyp } from "@/shared/lib/store-config";
import { getHome } from "@fikra/services/public";
import { createBanner, getAdminHome, saveHomeSections, updateBanner } from "@fikra/services/admin";
import type { Banner as HomeBanner, BannerWrite, HomeSections } from "@fikra/types";
import {
  api,
  type MarketerMe,
  type MerchantApplication,
  type NotificationItem,
} from "@/shared/lib/api";
import { translate } from "@/shared/lib/i18n";
import { customerFromApiUser } from "@/shared/lib/store-session";
import { DEFAULT_THEME } from "@/shared/lib/app-types";
import { normalizePalette, paletteColors, resolveThemeColors } from "@/shared/lib/palettes";
import { formatDate, formatMoney } from "@/shared/lib/format";
import {
  ADMIN_MODE_KEY,
  CART_KEY,
  CUSTOMER_MODE_KEY,
  STORAGE_KEY,
  loadPersisted,
  loadPlacedOrders,
  persistPlacedOrders,
  loadSavedCart,
  readStoredMode,
  sanitizeCartLines,
  saveCart,
  writeStoredMode,
} from "./persistence";
import type { DeviceWidth, MediaQuota, Mode, PersistedState, StoreSettings, Theme } from "./model";
import { initialState } from "./model";
import { phoneDigits } from "@/shared/lib/phone";
import type { Banner } from "@/shared/lib/mock";

const HOME_IMPORT_KEY = "fikra-home-imported-v1";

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

function bannersLookCustom(banners: Banner[] | undefined): banners is Banner[] {
  if (!banners?.length) return false;
  if (banners.length !== HERO_BANNERS.length) return true;
  return banners.some((banner, index) => {
    const seed = HERO_BANNERS[index];
    if (!seed) return true;
    return (
      banner.id !== seed.id ||
      banner.href !== seed.href ||
      banner.active !== seed.active ||
      Boolean(banner.image) ||
      Boolean(banner.title) ||
      Boolean(banner.body)
    );
  });
}

async function importLocalHome(
  storedBanners: Banner[] | undefined,
  storedSections: HomeSections | undefined,
) {
  if (typeof window === "undefined") return;
  if (window.localStorage.getItem(HOME_IMPORT_KEY) === "1") return;
  if (!bannersLookCustom(storedBanners) && !storedSections) {
    window.localStorage.setItem(HOME_IMPORT_KEY, "1");
    return;
  }
  const current = await getAdminHome();
  const known = new Set(current.banners.map((banner) => banner.id));
  if (bannersLookCustom(storedBanners)) {
    for (const banner of storedBanners) {
      const write = toBannerWrite(banner);
      if (known.has(banner.id)) await updateBanner(banner.id, write);
      else await createBanner(write);
    }
  }
  if (storedSections) await saveHomeSections(storedSections);
  window.localStorage.setItem(HOME_IMPORT_KEY, "1");
}

function toStoreBanner(banner: HomeBanner): Banner {
  const next: Banner = {
    id: banner.id,
    titleKey: banner.titleKey,
    bodyKey: banner.bodyKey,
    hue: banner.hue,
    active: banner.active,
    href: banner.href,
  };
  if (banner.title) next.title = banner.title;
  if (banner.body) next.body = banner.body;
  if (banner.image) next.image = banner.image;
  return next;
}

export function useBaseStore(surface: "store" | "admin" = "store") {
  const [state, setState] = useState<PersistedState>(initialState);
  const [device, setDevice] = useState<DeviceWidth>(null);
  const [hydrated, setHydrated] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [customerOrdersReady, setCustomerOrdersReady] = useState(false);
  const [marketerSignedIn, setMarketerSignedIn] = useState(false);
  const [marketerMe, setMarketerMe] = useState<MarketerMe | null>(null);
  const [blocksMarketerJoin, setBlocksMarketerJoin] = useState(false);
  const [rateStamp, setRateStamp] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notificationsUnread, setNotificationsUnread] = useState(0);
  const [merchantApplications, setMerchantApplications] = useState<MerchantApplication[]>([]);
  const [mediaQuota, setMediaQuota] = useState<MediaQuota>({
    usedBytes: 0,
    totalBytes: 0,
    fileCount: 0,
  });
  const lastPersistedRef = useRef<string | null>(null);
  const pendingHomeImportRef = useRef<{ banners?: Banner[]; sections?: HomeSections } | null>(null);

  useEffect(() => {
    const stored = loadPersisted();
    const savedCart = loadSavedCart();
    const pending: { banners?: Banner[]; sections?: HomeSections } = {};
    if (stored.banners) pending.banners = stored.banners;
    if (stored.sections) pending.sections = stored.sections;
    pendingHomeImportRef.current = pending;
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
    const storedPalette = normalizePalette(storedTheme?.palette);
    const theme: Theme =
      storedTheme?.palette && storedTheme?.mode
        ? {
            palette: storedPalette,
            mode: storedTheme.mode,
            shape: storedTheme.shape === "square" ? "square" : "rounded",
            colors: resolveThemeColors(
              storedPalette,
              storedTheme.mode,
              storedTheme.mode === "light"
                ? (storedTheme.colorsLight ?? storedTheme.colors)
                : (storedTheme.colorsDark ?? storedTheme.colors),
            ),
            colorsLight: resolveThemeColors(storedPalette, "light", storedTheme.colorsLight),
            colorsDark: resolveThemeColors(storedPalette, "dark", storedTheme.colorsDark),
          }
        : DEFAULT_THEME;
    const legacyMode: Mode = theme.mode === "dark" ? "dark" : "light";
    const customerMode =
      readStoredMode(CUSTOMER_MODE_KEY) ??
      (stored.customerMode === "dark" || stored.customerMode === "light"
        ? stored.customerMode
        : legacyMode);
    const adminMode =
      readStoredMode(ADMIN_MODE_KEY) ??
      (stored.adminMode === "dark" || stored.adminMode === "light" ? stored.adminMode : legacyMode);
    const deliveryAddresses =
      Array.isArray(stored.addresses) && stored.addresses[0] ? [stored.addresses[0]] : [];

    setState((prev) => ({
      ...prev,
      ...stored,
      addresses: deliveryAddresses,
      customerMode,
      adminMode,
      // Keep the last chosen display currency for the storefront and profile.
      currency: stored.currency === "SYP" ? "SYP" : "USD",
      // Payment currency follows the display currency until the customer picks one.
      checkoutCurrency:
        savedCart?.checkoutCurrency !== undefined
          ? savedCart.checkoutCurrency
          : stored.checkoutCurrency === "SYP" || stored.checkoutCurrency === "USD"
            ? stored.checkoutCurrency
            : null,
      // The cart lives on its own key, so a full snapshot that failed to save cannot drop it.
      cart: savedCart?.cart ?? sanitizeCartLines(stored.cart) ?? [],
      cartNote: savedCart?.cartNote ?? (typeof stored.cartNote === "string" ? stored.cartNote : ""),
      coupon: savedCart?.coupon !== undefined ? savedCart.coupon : (stored.coupon ?? null),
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
      banners: prev.banners,
      sections: prev.sections,
      settings: { ...prev.settings, ...(stored.settings ?? {}) },
    }));
    setHydrated(true);
  }, []);

  // Trust the API session. A marketer cookie is not a storefront customer,
  // and a merchant or pending merchant application cannot join as a marketer.
  const refreshProgramSession = useCallback(async () => {
    try {
      const result = surface === "admin" ? await api.adminMe() : await api.me();
      if (result.user.role === "marketer") {
        setMarketerSignedIn(true);
        setBlocksMarketerJoin(false);
        try {
          setMarketerMe(await api.marketerMe());
        } catch {
          setMarketerMe(null);
        }
        const customer = customerFromApiUser(result.user);
        const currency =
          result.user.displayCurrency === "SYP"
            ? "SYP"
            : result.user.displayCurrency === "USD"
              ? "USD"
              : undefined;
        setState((prev) => ({
          ...prev,
          role: "customer",
          customer,
          coupon: null,
          ...(currency ? { currency, checkoutCurrency: currency } : {}),
        }));
        return;
      }
      setMarketerSignedIn(false);
      setMarketerMe(null);
      if (result.user.role === "admin") {
        setBlocksMarketerJoin(false);
        if (surface === "admin") {
          setState((prev) => (prev.role === "admin" ? prev : { ...prev, role: "admin" }));
        }
        return;
      }
      if (result.user.role === "customer") {
        let tier: PriceTier =
          result.user.priceTier === "half" || result.user.priceTier === "wholesale"
            ? result.user.priceTier
            : "retail";
        try {
          const merchant = await api.merchantApplication();
          const status = merchant.application?.status ?? null;
          if (merchant.priceTier === "half" || merchant.priceTier === "wholesale") {
            tier = merchant.priceTier;
          }
          setBlocksMarketerJoin(
            merchant.priceTier === "half" ||
              merchant.priceTier === "wholesale" ||
              status === "pending" ||
              status === "approved",
          );
        } catch {
          setBlocksMarketerJoin(tier === "half" || tier === "wholesale");
        }
        const digits = phoneDigits(result.user.phone);
        if (digits) {
          setState((prev) => ({
            ...prev,
            priceTiers: { ...prev.priceTiers, [digits]: tier },
            coupon: tier === "retail" ? prev.coupon : null,
          }));
        }
        // A guest local role still ignores a customer cookie until login writes the customer.
        setState((prev) =>
          prev.role === "customer"
            ? prev
            : prev.role === "guest"
              ? prev
              : {
                  ...prev,
                  role: "customer",
                  customer: {
                    name: result.user.fullName,
                    phone: result.user.phone,
                    email: result.user.email,
                  },
                },
        );
        return;
      }
      setBlocksMarketerJoin(false);
    } catch {
      setMarketerSignedIn(false);
      setMarketerMe(null);
      setBlocksMarketerJoin(false);
      setState((prev) =>
        prev.role === "guest"
          ? prev
          : {
              ...prev,
              role: "guest",
              customer: null,
              currency: "USD",
              checkoutCurrency: null,
            },
      );
    } finally {
      setSessionChecked(true);
    }
  }, [surface]);

  useEffect(() => {
    if (!hydrated) return;
    void refreshProgramSession();
    const refresh = () => void refreshProgramSession();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [hydrated, state.role, refreshProgramSession]);

  const shopperSignedIn = state.role === "customer" || marketerSignedIn;

  const reloadCustomerOrders = useCallback(async () => {
    const orders = await api.myOrders();
    persistPlacedOrders(orders);
    setState((prev) => ({ ...prev, orders }));
  }, []);

  // Customer pages used to keep the checkout snapshot. Admin status and payment live on the API.
  useEffect(() => {
    if (!hydrated || !sessionChecked) return;
    if (surface === "admin" || state.role === "admin" || !shopperSignedIn) {
      setCustomerOrdersReady(true);
      return;
    }
    let cancelled = false;
    const load = () => {
      void reloadCustomerOrders()
        .catch(() => {
          /* keep the last known orders if the API is offline */
        })
        .finally(() => {
          if (!cancelled) setCustomerOrdersReady(true);
        });
    };
    load();
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      load();
    };
    const timer = window.setInterval(tick, 10_000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, [hydrated, sessionChecked, shopperSignedIn, state.role, reloadCustomerOrders, surface]);

  useEffect(() => {
    if (!hydrated) return;
    const { banners: _banners, sections: _sections, ...persisted } = state;
    const serialized = JSON.stringify(persisted);
    lastPersistedRef.current = serialized;
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      /* storage may be full or blocked — the prototype keeps working in memory */
    }
  }, [state, hydrated]);

  // Save the cart right away on its own key. It must survive a reload for every customer type.
  useEffect(() => {
    if (!hydrated) return;
    saveCart({
      cart: state.cart,
      cartNote: state.cartNote,
      coupon: state.coupon,
      checkoutCurrency: state.checkoutCurrency,
    });
  }, [hydrated, state.cart, state.cartNote, state.coupon, state.checkoutCurrency]);

  useEffect(() => {
    if (!hydrated) return;
    writeStoredMode(CUSTOMER_MODE_KEY, state.customerMode);
  }, [hydrated, state.customerMode]);

  useEffect(() => {
    if (!hydrated) return;
    writeStoredMode(ADMIN_MODE_KEY, state.adminMode);
  }, [hydrated, state.adminMode]);

  // Keep this tab in sync when another tab changes the shared state (e.g. admin
  // editing theme colors in one tab reflects in the customer view in another).
  // Light/dark choices stay on their own keys so one app cannot overwrite the other.
  useEffect(() => {
    const handler = (event: StorageEvent) => {
      if (event.key === CUSTOMER_MODE_KEY || event.key === ADMIN_MODE_KEY) {
        const mode =
          event.newValue === "dark" || event.newValue === "light" ? event.newValue : null;
        if (!mode) return;
        setState((prev) =>
          event.key === CUSTOMER_MODE_KEY
            ? prev.customerMode === mode
              ? prev
              : { ...prev, customerMode: mode }
            : prev.adminMode === mode
              ? prev
              : { ...prev, adminMode: mode },
        );
        return;
      }
      if (event.key === CART_KEY) {
        const saved = loadSavedCart();
        if (!saved) return;
        setState((prev) => ({
          ...prev,
          ...(saved.cart ? { cart: saved.cart } : {}),
          ...(saved.cartNote !== undefined ? { cartNote: saved.cartNote } : {}),
          ...(saved.coupon !== undefined ? { coupon: saved.coupon } : {}),
          ...(saved.checkoutCurrency !== undefined
            ? {
                checkoutCurrency: saved.checkoutCurrency,
                currency: saved.checkoutCurrency ?? prev.currency,
              }
            : {}),
        }));
        return;
      }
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
          orders: prev.orders,
          cart: prev.cart,
          theme: stored.theme ?? prev.theme,
          customerMode: readStoredMode(CUSTOMER_MODE_KEY) ?? prev.customerMode,
          adminMode: readStoredMode(ADMIN_MODE_KEY) ?? prev.adminMode,
          settings: { ...prev.settings, ...(stored.settings ?? {}) },
          categories: stored.categories ?? prev.categories,
          banners: prev.banners,
          sections: prev.sections,
          checkoutCurrency:
            stored.checkoutCurrency === "SYP" || stored.checkoutCurrency === "USD"
              ? stored.checkoutCurrency
              : stored.checkoutCurrency === null
                ? null
                : prev.checkoutCurrency,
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

  // Homepage slides and section flags live on the API, so every visitor sees the same home.
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    const load = async () => {
      try {
        if (surface === "admin" && state.role === "admin") {
          const pending = pendingHomeImportRef.current;
          try {
            await importLocalHome(pending?.banners, pending?.sections);
          } catch {
            /* keep going with the server copy if the one-time import cannot write */
          }
          pendingHomeImportRef.current = null;
        }
        const home =
          surface === "admin" && state.role === "admin" ? await getAdminHome() : await getHome();
        if (cancelled) return;
        setState((prev) => ({
          ...prev,
          banners: home.banners.map(toStoreBanner),
          sections: home.sections,
        }));
      } catch {
        if (surface === "admin" && state.role === "admin") {
          try {
            const home = await getHome();
            if (cancelled) return;
            setState((prev) => ({
              ...prev,
              banners: home.banners.map(toStoreBanner),
              sections: home.sections,
            }));
            return;
          } catch {
            /* keep the seed slides already in memory */
          }
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [hydrated, state.role, surface]);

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

  // Storefront prices use the last stored sell rate from the API.
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      api
        .rate()
        .then((data) => {
          if (cancelled) return;
          setUsdToSyp(data.usdToSyp);
          setDemoUsdToSyp(data.usdToSyp);
          setRateStamp((value) => value + 1);
          setState((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              rateMode: data.mode,
              manualRate: data.mode === "manual" ? data.usdToSyp : prev.settings.manualRate,
            },
          }));
        })
        .catch(() => {
          /* Keep the last cached stored rate. There is no built-in fallback. */
        });
    };
    load();
    const timer = window.setInterval(load, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const displayCurrencyRef = useRef(state.currency);
  displayCurrencyRef.current = state.currency;
  const customerKey = state.customer?.email ?? state.customer?.phone ?? "";

  // A signed-in customer sees the display currency saved on the account.
  // Checkout payment currency is left alone, and a newer local choice wins over a stale fetch.
  useEffect(() => {
    if (!hydrated) return;
    if (state.role !== "customer" || !customerKey) {
      return;
    }
    let cancelled = false;
    const currencyAtFetch = displayCurrencyRef.current;
    api
      .customerProfile()
      .then((profile) => {
        if (cancelled) return;
        if (displayCurrencyRef.current !== currencyAtFetch) return;
        const next = profile.displayCurrency === "SYP" ? "SYP" : "USD";
        setState((prev) =>
          prev.currency === next &&
          (prev.checkoutCurrency === null || prev.checkoutCurrency === next)
            ? prev
            : {
                ...prev,
                currency: next,
                checkoutCurrency: prev.checkoutCurrency === null ? null : next,
              },
        );
      })
      .catch(() => {
        /* Keep the last local choice if the profile cannot be read. */
      });
    return () => {
      cancelled = true;
    };
  }, [hydrated, state.role, customerKey]);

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
  }, [state.settings.logo, state.theme.palette]);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(key, vars),
    [],
  );

  const money = useCallback(
    (usd: number, currency?: Currency) => formatMoney(usd, currency ?? state.currency, state.lang),
    [state.currency, state.lang, rateStamp],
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
    hydrated,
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
    sessionChecked,
    customerOrdersReady,
    reloadCustomerOrders,
    marketerSignedIn,
    marketerMe,
    blocksMarketerJoin,
    refreshProgramSession,
  };
}
