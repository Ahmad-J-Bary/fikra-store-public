import type { Order } from "@fikra/types";
import type { ApiOrder, ApiUser, CreateOrderInput } from "./api-shared/types.ts";
import { toOrder } from "./api-shared/transform.ts";
import { request } from "@fikra/lib";

export const checkoutApi = {
  requestOtp: (phone: string): Promise<{ success: boolean; code?: string }> =>
    request<{ success: boolean; code?: string }>("/auth/otp/request", {
      method: "POST",
      body: JSON.stringify({ phone }),
    }),

  /** Check the code and open a customer session cookie. */
  verifyOtp: (phone: string, code: string): Promise<{ success: boolean; user: ApiUser }> =>
    request<{ success: boolean; user: ApiUser }>("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone, code }),
    }),
  createOrder: async (input: CreateOrderInput): Promise<Order> =>
    toOrder(
      await request<ApiOrder>("/orders", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    ),
};
