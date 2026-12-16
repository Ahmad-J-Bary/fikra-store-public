/** Arabic admin strings, split by admin area. */
import { adminShell } from "./adminShell";
import { adminOrders } from "./adminOrders";
import { adminProducts } from "./adminProducts";
import { adminSettings } from "./adminSettings";
import { adminMarketers } from "./adminMarketers";

export const admin = {
  ...adminShell,
  ...adminOrders,
  ...adminProducts,
  ...adminSettings,
  ...adminMarketers,
} as const;
