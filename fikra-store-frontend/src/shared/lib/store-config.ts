import type { Banner } from "./mock";

/** Which map the contact page shows. The admin picks it in the settings. */
export type MapProvider = "google" | "openstreetmap";

/** Static store details. Business data (products, orders, users) comes from the API. */
export const STORE = {
  name: { ar: "متجر فكرة" },
  slug: "fikra-store",
  tagline: {
    ar: "منتجات ذكية مختارة بعناية، وطلب سهل عبر واتساب.",
  },
  whatsapp: "963947986971",
  phone: "+963 947 986 971",
  email: "hello@fikra.store",
  address: {
    ar: "طريق الدانا الزراعي — شارع المولات، الدانا، إدلب",
  },
  location: {
    /** The pin on Google Maps for متجر فكرة. */
    lat: 36.2059333,
    lng: 36.7617075,
    /** Short link the customer opens in the Maps app. */
    mapUrl: "https://maps.app.goo.gl/A1yUMnnRFD3sX85V8",
    /** Google embed: the same map, with its own zoom controls. */
    embedUrl: "https://www.google.com/maps?q=36.2059333,36.7617075&z=17&hl=ar&output=embed",
    zoom: 16,
  },
  hours: { ar: "كل يوم ١٠:٠٠ صباحاً — ٨:٠٠ مساءً" },
  legalName: { ar: "فكرة للتجارة والتوزيع" },
  invoicePrefix: "FK",
  invoiceFooter: {
    ar: "شكراً لثقتك بنا. الفاتورة صادرة عن المتجر ولا تُعدّل بعد الإصدار.",
  },
} as const;

const RATE_CACHE_KEY = "fikra-usd-syp-rate";

function readCachedRate(): number {
  if (typeof window === "undefined") return 0;
  try {
    const value = Number(window.localStorage.getItem(RATE_CACHE_KEY));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

/** 1 USD = N new Syrian pounds. 0 means no stored rate is available yet. */
export let USD_TO_SYP = readCachedRate();
export function setUsdToSyp(value: number) {
  if (!(Number.isFinite(value) && value > 0)) return;
  USD_TO_SYP = value;
  DEMO_USD_TO_SYP = value;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RATE_CACHE_KEY, String(value));
  } catch {
    /* Private mode can refuse storage. The in-memory rate still applies. */
  }
}

export const RATE_SOURCE = {
  ar: "سعر المبيع من sp-today.com",
};
export const RATE_UPDATED = "";

/* Compat aliases kept so older screens keep compiling. */
export let DEMO_USD_TO_SYP = USD_TO_SYP;
export function setDemoUsdToSyp(value: number) {
  setUsdToSyp(value);
}
export const DEMO_RATE_SOURCE = RATE_SOURCE;
export const DEMO_RATE_UPDATED = RATE_UPDATED;
export const DEMO_OTP = "123456";
/**
 * Admin account created by the API seed. The prototype role switch runs in the
 * browser only, so the app signs in with this account to get a real session
 * cookie for the media endpoints.
 */
export const DEMO_ADMIN = { email: "admin@fikra.store", password: "admin12345" } as const;
export const DEMO_QUOTA = { usedGb: 0, totalGb: 5 };

/** Home page banner content. */
export const HERO_BANNERS: Banner[] = [
  {
    id: "b1",
    titleKey: "home.hero1Title",
    bodyKey: "home.hero1Body",
    hue: 142,
    active: true,
    href: "/shop",
  },
  {
    id: "b2",
    titleKey: "home.hero2Title",
    bodyKey: "home.hero2Body",
    hue: 28,
    active: true,
    href: "/shop?offers=1",
  },
  {
    id: "b3",
    titleKey: "home.hero3Title",
    bodyKey: "home.hero3Body",
    hue: 210,
    active: true,
    href: "/shop?cat=home",
  },
];
