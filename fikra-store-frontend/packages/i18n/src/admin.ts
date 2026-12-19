/** Arabic admin strings, split by admin area. */
import { adminShell } from "./adminShell.ts";
import { adminOrders } from "./adminOrders.ts";
import { adminProducts } from "./adminProducts.ts";
import { adminSettings } from "./adminSettings.ts";
import { adminMarketers } from "./adminMarketers.ts";

export const admin = {
  ...adminShell,
  ...adminOrders,
  ...adminProducts,
  ...adminSettings,
  ...adminMarketers,
} as const;
