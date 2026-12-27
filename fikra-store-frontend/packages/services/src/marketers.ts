import type {
  MarketerAdminDetail,
  MarketerAdminRow,
  MarketerApplyInput,
  MarketerDefaults,
  MarketerMe,
} from "./api-shared/types.ts";
import { ensureAdminSession } from "./api-shared/session.ts";
import { request } from "@fikra/api-client";

export const marketersApi = {
  applyMarketer: (input: MarketerApplyInput): Promise<MarketerMe> =>
    request<MarketerMe>("/marketers/apply", {
      method: "POST",
      body: JSON.stringify({
        channels: input.channels,
        link: input.link ?? "",
        links: input.links ?? {},
        note: input.note ?? "",
        methods: input.methods.map((item) => ({
          k: item.k,
          details: { number: item.details.number ?? "" },
        })),
        fav: input.fav,
        agree: input.agree,
      }),
    }),
  loginMarketer: (email: string, password: string, remember = true): Promise<MarketerMe> =>
    request<MarketerMe>("/marketers/login", {
      method: "POST",
      body: JSON.stringify({ email, password, remember }),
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
    input: {
      code: string;
      customerDiscountPct: number;
      commissionPct: number;
      personalDiscountPct: number;
      personalDiscountEnabled: boolean;
      codeActive: boolean;
      codeStartsAt: string | null;
      codeEndsAt: string | null;
    },
  ): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/marketers/${encodeURIComponent(id)}/approve`, {
      method: "POST",
      body: JSON.stringify({
        code: input.code,
        customer_discount_pct: input.customerDiscountPct,
        commission_pct: input.commissionPct,
        personal_discount_pct: input.personalDiscountPct,
        personal_discount_enabled: input.personalDiscountEnabled,
        code_active: input.codeActive,
        code_starts_at: input.codeStartsAt,
        code_ends_at: input.codeEndsAt,
      }),
    });
  },
  updateMarketer: async (
    id: string,
    input: {
      code: string;
      customerDiscountPct: number;
      commissionPct: number;
      personalDiscountPct: number;
      personalDiscountEnabled: boolean;
      codeActive: boolean;
      codeStartsAt: string | null;
      codeEndsAt: string | null;
    },
  ): Promise<void> => {
    await ensureAdminSession();
    await request<unknown>(`/admin/marketers/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({
        code: input.code,
        customer_discount_pct: input.customerDiscountPct,
        commission_pct: input.commissionPct,
        personal_discount_pct: input.personalDiscountPct,
        personal_discount_enabled: input.personalDiscountEnabled,
        code_active: input.codeActive,
        code_starts_at: input.codeStartsAt,
        code_ends_at: input.codeEndsAt,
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
