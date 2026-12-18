import type { MediaItem } from "@/lib/mock";
import type { ApiMedia, ApiMediaQuota, MediaLibrary } from "@/features/shared/types";
import { toMedia } from "@/features/shared/transform";
import { ensureAdminSession } from "@/features/shared/session";
import { request } from "@/lib/http";

export const mediaApi = {
  media: async (): Promise<MediaLibrary> => {
    await ensureAdminSession();
    const data = await request<{ items: ApiMedia[]; quota: ApiMediaQuota }>("/admin/media");
    return { items: data.items.map(toMedia), quota: data.quota };
  },
  uploadMedia: async (files: File[]): Promise<MediaItem[]> => {
    await ensureAdminSession();
    const form = new FormData();
    for (const file of files) form.append("file", file, file.name);
    const data = await request<{ items: ApiMedia[] }>("/admin/media/upload", {
      method: "POST",
      body: form,
    });
    return data.items.map(toMedia);
  },
  deleteMedia: async (id: string) => {
    await ensureAdminSession();
    return request<{ items: ApiMedia[] }>(`/admin/media/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
