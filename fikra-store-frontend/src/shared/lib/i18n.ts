/**
 * Every visible string of the store lives in ./i18n/*. Arabic only.
 * Components call t("key"); no copy is hardcoded in JSX.
 */
import { account } from "@/shared/i18n/account";
import { admin } from "@/shared/i18n/admin";
import { checkout } from "@/shared/i18n/checkout";
import { common } from "@/shared/i18n/common";
import { errors } from "@/shared/i18n/errors";
import { store } from "@/shared/i18n/store";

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

export { translate } from "@/shared/i18n/errors";
