import { USD_TO_SYP, STORE } from "./store-config";
import type { Lang } from "./i18n";
import {
  currencySymbol,
  formatAmount,
  formatCount,
  formatDate,
  formatIsoYmd,
  formatRelative,
} from "@fikra/utils";

export type Currency = "SYP" | "USD";
export { currencySymbol, formatAmount, formatCount, formatDate, formatIsoYmd, formatRelative };

const SYP_LABEL: Record<Lang, string> = {
  ar: "ل.س",
};

/** Convert from the base USD price used by the demo catalog into a display currency. */
export function convert(usd: number, currency: Currency): number {
  return currency === "SYP" && USD_TO_SYP > 0 ? usd * USD_TO_SYP : usd;
}

/** Full price label: "45,000.00 ل.س" / "45.00 $". Callers that paint this must keep the mark after the amount. */
export function formatMoney(usd: number, currency: Currency, lang: Lang): string {
  // Without an exchange rate, show USD so the amount is never a false zero.
  const shown: Currency = currency === "SYP" && !(USD_TO_SYP > 0) ? "USD" : currency;
  const amount = formatAmount(convert(usd, shown), shown);
  return `${amount} ${shown === "USD" ? "$" : SYP_LABEL[lang]}`;
}

/** Price label for a placed order, using the rate frozen at checkout when one exists. */
export function formatOrderMoney(usd: number, currency: Currency, rate?: number): string {
  const fx = currency === "SYP" ? (rate && rate > 0 ? rate : USD_TO_SYP) : 1;
  const shown: Currency = currency === "SYP" && !(fx > 0) ? "USD" : currency;
  const amount = formatAmount(shown === "SYP" ? usd * fx : usd, shown);
  return `${amount} ${shown === "USD" ? "$" : SYP_LABEL.ar}`;
}

/** Amount with its short symbol, without a currency code: "45.00 $" or "45,000.00 ل.س". */
export function formatMoneyLabel(value: number, currency: Currency): string {
  const amount = formatAmount(value, currency);
  return `${amount} ${currency === "USD" ? "$" : SYP_LABEL.ar}`;
}

export function formatCurrencyLabel(currency: Currency, _lang: Lang): string {
  return currencySymbol(currency);
}

export function waLink(message: string, phone?: string): string {
  const digits = (phone ?? STORE.whatsapp).replace(/\D/g, "");
  const base = `https://wa.me/${digits || STORE.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
