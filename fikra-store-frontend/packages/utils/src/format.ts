export type Lang = "ar";
export type Currency = "SYP" | "USD";

const SYP_LABEL: Record<Lang, string> = {
  ar: "ل.س",
};

/** Amount only, tabular numerals, no currency code. SYP is always rounded to a whole number, USD keeps two decimals. */
export function formatAmount(value: number, currency: Currency): string {
  const decimals = currency === "SYP" ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/** Admin list rows: fixed `yyyy/mm/dd` (Latin digits) for narrow columns. */
export function formatIsoYmd(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}/${m}/${day}`;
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

export function currencySymbol(currency: Currency): string {
  return currency === "USD" ? "$" : SYP_LABEL.ar;
}
