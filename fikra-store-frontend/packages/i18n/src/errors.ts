/** Arabic strings: errors domain. */
import { account } from "./account.ts";
import { admin } from "./admin.ts";
import { checkout } from "./checkout.ts";
import { common } from "./common.ts";
import { store } from "./store.ts";

export const errors = {
  "common.retry": "حاول مرة أخرى",
  "common.error": "حدث خطأ ما",
  "common.errorBody": "لم نتمكن من تحميل هذا القسم. تحقق من الاتصال وحاول مجدداً.",
} as const;

const merged = { ...common, ...store, ...checkout, ...account, ...admin, ...errors };

/** Translate a key into Arabic, with {var} interpolation. */
export function translate(key: string, vars?: Record<string, string | number>): string {
  const raw = (merged as Record<string, string>)[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
}
