/**
 * Every visible string of the store lives in this package. Arabic only.
 * Components call t("key"); no copy is hardcoded in JSX.
 */
import { account } from "./account.ts";
import { admin } from "./admin.ts";
import { checkout } from "./checkout.ts";
import { common } from "./common.ts";
import { errors } from "./errors.ts";
import { store } from "./store.ts";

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

export { account } from "./account.ts";
export { admin } from "./admin.ts";
export { checkout } from "./checkout.ts";
export { common } from "./common.ts";
export { errors } from "./errors.ts";
export { store } from "./store.ts";
export { translate } from "./errors.ts";
