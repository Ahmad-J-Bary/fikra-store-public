import type { MarketerAdminDetail, MarketerAdminRow, MarketerApplyInput, MarketerDefaults, MarketerMe } from "@/modules/api-shared/types";
import { ensureAdminSession } from "@/modules/api-shared/session";
import { request } from "@/shared/lib/http";

export const marketersApi = {
  applyMarketer: (input: MarketerApplyInput): Promise<MarketerMe> =>
    request<MarketerMe>("/marketers/apply", {
      method: "POST",
      body: JSON.stringify({
        full_name: input.fullName,
        phone: input.phone,
        password: input.password,
        instagram: input.instagram ?? "",
        whatsapp: input.whatsapp ?? "",
        note: input.note ?? "",
      }),
    }),
  loginMarketer: (phone: string, password: string): Promise<MarketerMe> =>
    request<MarketerMe>("/marketers/login", {
      method: "POST",
      body: JSON.stringify({ phone, password }),
    }),
  marketerMe: (): Promise<MarketerMe> => request<MarketerMe>("/marketers/me"),
  adminMarketers: async (): Promise<MarketerAdminRow[]> => {
    await ensureAdminSession();
    return request<MarketerAdminRow[]>("/admin/marketers");
  },
  marketerDetail: async (id: string): Promise<MarketerAdminDetail> => {
    await ensureAdminSession();
    return request<MarketerAdminDetail>(`/admin/marketers/${encodeURIComponent(id)}`);
  },
  marketerDefaults: async (): Promise<MarketerDefaults> => {
    await ensureAdminSession();
    return request<MarketerDefaults>("/admin/marketers/defaults");
  },
  saveMarketerDefaults: async (input: MarketerDefaults): Promise<MarketerDefaults> => {
    await ensureAdminSession();
    return request<MarketerDefaults>("/admin/marketers/defaults", {
      method: "PUT",
      body: JSON.stringify({
        customer_discount_pct: input.customerDiscountPct,
        commission_pct: input.commissionPct,
      }),
    });
  },
  approveMarketer: async (
    id: string,
    input: { code: string; customerDiscountPct: number; commissionPct: number },
  ): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/marketers/${encodeURIComponent(id)}/approve`, {
      method: "POST",
      body: JSON.stringify({
        code: input.code,
        customer_discount_pct: input.customerDiscountPct,
        commission_pct: input.commissionPct,
      }),
    });
  },
  updateMarketer: async (
    id: string,
    input: { code: string; customerDiscountPct: number; commissionPct: number },
  ): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/marketers/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({
        code: input.code,
        customer_discount_pct: input.customerDiscountPct,
        commission_pct: input.commissionPct,
      }),
    });
  },
  rejectMarketer: async (id: string): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/marketers/${encodeURIComponent(id)}/reject`, {
      method: "POST",
    });
  },
  setMarketerStatus: async (id: string, status: "active" | "suspended"): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/marketers/${encodeURIComponent(id)}/status`, {
      method: "POST",
      body: JSON.stringify({ status }),
    });
  },
  payMarketerCommissions: async (id: string, orders: string[]): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/marketers/${encodeURIComponent(id)}/commissions/pay`, {
      method: "POST",
      body: JSON.stringify({ orders }),
    });
  },
};
