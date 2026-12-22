import type { MediaItem } from "@fikra/types";
import type { ApiMedia, ApiMediaQuota, MediaLibrary } from "./api-shared/types.ts";
import { toMedia } from "./api-shared/transform.ts";
import { ensureAdminSession } from "./api-shared/session.ts";
import { request } from "@fikra/api-client";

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
