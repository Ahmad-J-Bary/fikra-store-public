import { request } from "@/lib/http";

export const cartApi = {
  lookupCoupon: (code: string): Promise<{ code: string; customerDiscountPct: number }> =>
    request<{ code: string; customerDiscountPct: number }>(
      `/marketers/code/${encodeURIComponent(code)}`,
    ),
};
