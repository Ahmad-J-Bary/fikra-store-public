import { USD_TO_SYP, STORE } from "./store-config";
import type { Lang } from "./i18n";
import {
  currencySymbol,
  formatAmount,
  formatCount,
  formatDate,
  formatRelative,
} from "@fikra/utils";

export type Currency = "SYP" | "USD";
export { currencySymbol, formatAmount, formatCount, formatDate, formatRelative };

const SYP_LABEL: Record<Lang, string> = {
  ar: "ل.س",
};

/** Convert from the base USD price used by the demo catalog into a display currency. */
export function convert(usd: number, currency: Currency): number {
  return currency === "SYP" ? usd * USD_TO_SYP : usd;
}

/** Full price label: "٤٥,٠٠٠ ل.س" / "$45.00". Always LTR-isolated by the callers. */
export function formatMoney(usd: number, currency: Currency, lang: Lang): string {
  const amount = formatAmount(convert(usd, currency), currency);
  return currency === "USD" ? `$${amount}` : `${amount} ${SYP_LABEL[lang]}`;
}

/** Amount with its short symbol, without a currency code: "$45.00" or "45,000 ل.س". */
export function formatMoneyLabel(value: number, currency: Currency): string {
  const amount = formatAmount(value, currency);
  return currency === "USD" ? `$${amount}` : `${amount} ${SYP_LABEL.ar}`;
}

export function formatCurrencyLabel(currency: Currency, _lang: Lang): string {
  return currencySymbol(currency);
}

export function waLink(message: string, phone?: string): string {
  const digits = (phone ?? STORE.whatsapp).replace(/\D/g, "");
  return `https://wa.me/${digits || STORE.whatsapp}?text=${encodeURIComponent(message)}`;
}
