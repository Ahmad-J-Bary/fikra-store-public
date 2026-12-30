import type {
  ApiUser,
  MerchantApplication,
  MerchantApplicationInput,
  MerchantApplicationState,
} from "./api-shared/types.ts";
import { ensureAdminSession } from "./api-shared/session.ts";
import { request } from "@fikra/api-client";

export const customersApi = {
  customerTier: async (_phone?: string): Promise<string> =>
    (await request<{ tier: string }>("/customers/tier")).tier,

  customerProfile: (): Promise<ApiUser> => request<ApiUser>("/customers/profile"),
  saveCustomerProfile: (input: {
    displayCurrency?: "USD" | "SYP";
    fullName?: string;
    phone?: string;
  }): Promise<ApiUser> =>
    request<ApiUser>("/customers/profile", {
      method: "POST",
      body: JSON.stringify({
        ...(input.displayCurrency ? { display_currency: input.displayCurrency } : {}),
        ...(input.fullName !== undefined ? { full_name: input.fullName } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
      }),
    }),

  /** Send a phone verification code for checkout. */
  adminCustomers: (): Promise<ApiUser[]> => request<ApiUser[]>("/admin/customers"),
  customerTiers: (): Promise<{ phone: string; tier: string }[]> =>
    request<{ phone: string; tier: string }[]>("/admin/customers/tiers"),
  setCustomerTier: (phone: string, tier: string): Promise<{ phone: string; tier: string }> =>
    request<{ phone: string; tier: string }>("/admin/customers/tiers", {
      method: "POST",
      body: JSON.stringify({ phone, tier }),
    }),

  /** The signed-in customer's own merchant application and current type. */
  merchantApplication: (_phone?: string): Promise<MerchantApplicationState> =>
    request<MerchantApplicationState>("/customers/merchant-application"),
  applyMerchant: (input: MerchantApplicationInput): Promise<MerchantApplicationState> =>
    request<MerchantApplicationState>("/customers/merchant-application", {
      method: "POST",
      body: JSON.stringify({
        phone: input.phone,
        full_name: input.fullName,
        store_name: input.storeName,
        business_type: input.businessType,
        city: input.city,
        expected_quantity: input.expectedQuantity,
        whatsapp: input.whatsapp ?? "",
        note: input.note ?? "",
      }),
    }),
  saveMerchantStoreName: (storeName: string): Promise<MerchantApplicationState> =>
    request<MerchantApplicationState>("/customers/merchant-application", {
      method: "PATCH",
      body: JSON.stringify({ store_name: storeName }),
    }),
  adminMerchantApplications: async (): Promise<MerchantApplication[]> => {
    await ensureAdminSession();
    return request<MerchantApplication[]>("/admin/customers/applications");
  },
  rejectMerchantApplication: async (id: string, reason: string): Promise<MerchantApplication> => {
    await ensureAdminSession();
    return request<MerchantApplication>(
      `/admin/customers/applications/${encodeURIComponent(id)}/reject`,
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      },
    );
  },

  /* ---------- marketers ---------- */
};
