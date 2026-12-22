import { request } from "@fikra/api-client";
import {
  bannerSchema,
  DEFAULT_HOME_BANNERS,
  DEFAULT_HOME_SECTIONS,
  homePayloadSchema,
  type Banner,
  type BannerWrite,
  type HomePayload,
  type HomeSections,
} from "@fikra/types";

function parseHome(data: unknown): HomePayload {
  return homePayloadSchema.parse(data);
}

function fallbackHome(): HomePayload {
  return { banners: DEFAULT_HOME_BANNERS, sections: DEFAULT_HOME_SECTIONS };
}

/** Public homepage payload. Falls back to the seed slides if the API is down. */
export async function getHome(): Promise<HomePayload> {
  try {
    return parseHome(await request<unknown>("/home"));
  } catch {
    return fallbackHome();
  }
}

export async function getAdminHome(): Promise<HomePayload> {
  return parseHome(await request<unknown>("/admin/home"));
}

export async function saveHomeSections(sections: HomeSections): Promise<HomeSections> {
  const payload = parseHome(
    await request<unknown>("/admin/home/sections", {
      method: "PUT",
      body: JSON.stringify(sections),
    }),
  );
  return payload.sections;
}

export async function createBanner(input: BannerWrite): Promise<Banner> {
  return bannerSchema.parse(
    await request<unknown>("/admin/banners", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  );
}

export async function updateBanner(id: string, input: BannerWrite): Promise<Banner> {
  return bannerSchema.parse(
    await request<unknown>(`/admin/banners/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  );
}

export async function deleteBanner(id: string): Promise<void> {
  await request<unknown>(`/admin/banners/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function reorderBanners(ids: string[]): Promise<Banner[]> {
  const payload = parseHome(
    await request<unknown>("/admin/banners/reorder", {
      method: "PUT",
      body: JSON.stringify({ ids }),
    }),
  );
  return payload.banners;
}

export async function setBannerActive(id: string, active: boolean): Promise<Banner> {
  return bannerSchema.parse(
    await request<unknown>(`/admin/banners/${encodeURIComponent(id)}/active`, {
      method: "PUT",
      body: JSON.stringify({ active }),
    }),
  );
}
