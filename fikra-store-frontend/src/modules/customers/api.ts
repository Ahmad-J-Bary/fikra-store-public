import type { ApiUser, MerchantApplication, MerchantApplicationInput, MerchantApplicationState } from "@/modules/api-shared/types";
import { ensureAdminSession } from "@/modules/api-shared/session";
import { request } from "@/shared/lib/http";

export const customersApi = {
  customerTier: async (phone: string): Promise<string> =>
    (await request<{ tier: string }>(`/customers/tier?phone=${encodeURIComponent(phone)}`)).tier,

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
  merchantApplication: (phone: string): Promise<MerchantApplicationState> =>
    request<MerchantApplicationState>(
      `/customers/merchant-application?phone=${encodeURIComponent(phone)}`,
    ),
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
