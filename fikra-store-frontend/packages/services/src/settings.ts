import type { StoreBranding } from "./api-shared/types.ts";
import { request } from "@fikra/api-client";

export const settingsApi = {
  branding: (): Promise<StoreBranding> => request<StoreBranding>("/settings"),
  rate: (): Promise<{ usdToSyp: number; source: string; updatedAt: string; mode: "live" | "manual" }> =>
    request<{ usdToSyp: number; source: string; updatedAt: string; mode: "live" | "manual" }>("/rate"),
  saveRate: (input: {
    mode: "live" | "manual";
    usdToSyp?: number;
  }): Promise<{ usdToSyp: number; source: string; updatedAt: string; mode: "live" | "manual" }> =>
    request("/admin/rate", {
      method: "PUT",
      body: JSON.stringify({
        mode: input.mode,
        ...(input.usdToSyp === undefined ? {} : { usdToSyp: input.usdToSyp }),
      }),
    }),
  refreshRate: (): Promise<{
    usdToSyp: number;
    source: string;
    updatedAt: string;
    mode: "live" | "manual";
  }> =>
    request("/admin/rate/refresh", {
      method: "POST",
    }),
  saveBranding: (input: {
    storeName: string;
    logoUrl: string | null;
    whatsapp?: string | undefined;
  }): Promise<StoreBranding> =>
    request<StoreBranding>("/admin/settings", {
      method: "PUT",
      body: JSON.stringify({
        store_name: input.storeName,
        logo_url: input.logoUrl,
        ...(input.whatsapp === undefined ? {} : { whatsapp: input.whatsapp }),
      }),
    }),
};
