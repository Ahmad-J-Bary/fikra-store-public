import { authApi } from "@/modules/auth/api";
import { cartApi } from "@/modules/cart/api";
import { catalogApi } from "@/modules/catalog/api";
import { checkoutApi } from "@/modules/checkout/api";
import { customersApi } from "@/modules/customers/api";
import { marketersApi } from "@/modules/marketers/api";
import { mediaApi } from "@/modules/media/api";
import { notificationsApi } from "@/modules/notifications/api";
import { ordersApi } from "@/modules/orders/api";
import { settingsApi } from "@/modules/settings/api";
import { API_ORIGIN, ApiError, mediaUrl } from "@/shared/lib/http";
import { ITEM_UNAVAILABLE } from "@/modules/api-shared/types";

export { API_ORIGIN, ApiError, mediaUrl, ITEM_UNAVAILABLE };
export { ensureAdminSession } from "@/modules/api-shared/session";
export type * from "@/modules/api-shared/types";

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
