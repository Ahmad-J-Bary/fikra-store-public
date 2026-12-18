import { authApi } from "@/features/auth/api";
import { cartApi } from "@/features/cart/api";
import { catalogApi } from "@/features/catalog/api";
import { checkoutApi } from "@/features/checkout/api";
import { customersApi } from "@/features/customers/api";
import { marketersApi } from "@/features/marketers/api";
import { mediaApi } from "@/features/media/api";
import { notificationsApi } from "@/features/notifications/api";
import { ordersApi } from "@/features/orders/api";
import { settingsApi } from "@/features/settings/api";
import { API_ORIGIN, ApiError, mediaUrl } from "@/lib/http";
import { ITEM_UNAVAILABLE } from "@/features/shared/types";

export { API_ORIGIN, ApiError, mediaUrl, ITEM_UNAVAILABLE };
export { ensureAdminSession } from "@/features/shared/session";
export type * from "@/features/shared/types";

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
