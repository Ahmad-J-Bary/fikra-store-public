import { authApi } from "@fikra/services";
import { cartApi } from "@fikra/services";
import { catalogApi } from "@fikra/services";
import { checkoutApi } from "@fikra/services";
import { customersApi } from "@fikra/services";
import { marketersApi } from "@fikra/services";
import { mediaApi } from "@fikra/services";
import { notificationsApi } from "@fikra/services";
import { ordersApi } from "@fikra/services";
import { settingsApi } from "@fikra/services";
import { API_ORIGIN, ApiError, mediaUrl } from "@/shared/lib/http";
import { ITEM_UNAVAILABLE } from "@fikra/services";

export { API_ORIGIN, ApiError, mediaUrl, ITEM_UNAVAILABLE };
export { ensureAdminSession } from "@fikra/services";
export type * from "@fikra/services";

export const api = {
  ...catalogApi,
  ...cartApi,
  ...checkoutApi,
  ...ordersApi,
  ...customersApi,
  ...marketersApi,
  ...settingsApi,
  ...authApi,
  ...mediaApi,
  ...notificationsApi,
};
