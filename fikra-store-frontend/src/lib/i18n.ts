/**
 * Every visible string of the store lives in ./i18n/*. Arabic only.
 * Components call t("key"); no copy is hardcoded in JSX.
 */
import { account } from "@/i18n/account";
import { admin } from "@/i18n/admin";
import { checkout } from "@/i18n/checkout";
import { common } from "@/i18n/common";
import { errors } from "@/i18n/errors";
import { store } from "@/i18n/store";

export type Lang = "ar";

export const dict = {
  ...common,
  ...store,
  ...checkout,
  ...account,
  ...admin,
  ...errors,
} as const;

export type DictKey = keyof typeof dict;

export { translate } from "@/i18n/errors";
