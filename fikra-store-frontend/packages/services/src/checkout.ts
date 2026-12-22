import type { Order } from "@fikra/types";
import type { ApiOrder, CreateOrderInput } from "./api-shared/types.ts";
import { toOrder } from "./api-shared/transform.ts";
import { request } from "@fikra/api-client";

export const checkoutApi = {
  createOrder: async (input: CreateOrderInput): Promise<Order> =>
    toOrder(
      await request<ApiOrder>("/orders", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    ),
};
