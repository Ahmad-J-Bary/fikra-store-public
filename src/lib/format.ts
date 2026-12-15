import { USD_TO_SYP, STORE } from "./store-config";
import type { Lang } from "./i18n";

export type Currency = "SYP" | "USD";

const SYP_LABEL: Record<Lang, string> = {
  ar: "ل.س",
  en: "SYP",
};

/** Convert from the base USD price used by the demo catalog into a display currency. */
export function convert(usd: number, currency: Currency): number {
  return currency === "SYP" ? usd * USD_TO_SYP : usd;
}

/** Amount only, tabular numerals, no currency code. */
export function formatAmount(value: number, currency: Currency): string {
  const digits = currency === "USD" ? 2 : 0;
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** Full price label: "٤٥,٠٠٠ ل.س" / "$45.00". Always LTR-isolated by the callers. */
export function formatMoney(usd: number, currency: Currency, lang: Lang): string {
  const amount = formatAmount(convert(usd, currency), currency);
  return currency === "USD" ? `$${amount}` : `${amount} ${SYP_LABEL[lang]}`;
}

/** Short symbol only: "$" or "ل.س". */
export function currencySymbol(currency: Currency): string {
  return currency === "USD" ? "$" : SYP_LABEL.ar;
}

/** Amount with its short symbol, without a currency code: "$45.00" or "45,000 ل.س". */
export function formatMoneyLabel(value: number, currency: Currency): string {
  const amount = formatAmount(value, currency);
  return currency === "USD" ? `$${amount}` : `${amount} ${SYP_LABEL.ar}`;
}

export function formatCurrencyLabel(currency: Currency, _lang: Lang): string {
  return currencySymbol(currency);
}

export function formatDate(iso: string, lang: Lang, withTime = false): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-SY-u-nu-latn" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(d);
}

export function formatRelative(iso: string, lang: Lang): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return lang === "ar" ? "الآن" : "just now";
  if (mins < 60) return lang === "ar" ? `قبل ${mins} دقيقة` : `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return lang === "ar" ? `قبل ${hours} ساعة` : `${hours} h ago`;
  const days = Math.round(hours / 24);
  return lang === "ar" ? `قبل ${days} يوم` : `${days} d ago`;
}

/** Digits are rendered LTR-isolated everywhere, but grouped with the interface language. */
export function formatCount(n: number, lang: Lang): string {
  return new Intl.NumberFormat(lang === "ar" ? "ar-SY-u-nu-latn" : "en-US").format(n);
}

export function waLink(message: string, phone?: string): string {
  const digits = (phone ?? STORE.whatsapp).replace(/\D/g, "");
  return `https://wa.me/${digits || STORE.whatsapp}?text=${encodeURIComponent(message)}`;
}
