import type { StoreBranding } from "@/modules/api-shared/types";
import { request } from "@/shared/lib/http";

export const settingsApi = {
  branding: (): Promise<StoreBranding> => request<StoreBranding>("/settings"),
  rate: (): Promise<{ usdToSyp: number; source: string; updatedAt: string }> =>
    request<{ usdToSyp: number; source: string; updatedAt: string }>("/rate"),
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
