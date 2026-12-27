export const APPLY_CHANNELS = [
  {
    id: "instagram",
    labelKey: "marketer.channelInstagram",
    placeholder: "https://www.instagram.com/",
  },
  {
    id: "tiktok",
    labelKey: "marketer.channelTiktok",
    placeholder: "https://www.tiktok.com/@",
  },
  {
    id: "facebook",
    labelKey: "marketer.channelFacebook",
    placeholder: "https://www.facebook.com/people",
  },
  {
    id: "whatsapp",
    labelKey: "marketer.channelWhatsapp",
    placeholder: "https://wa.me/",
  },
  {
    id: "telegram",
    labelKey: "marketer.channelTelegram",
    placeholder: "https://t.me/",
  },
  { id: "other", labelKey: "marketer.channelOther", placeholder: "https://" },
] as const;

export type ApplyChannelId = (typeof APPLY_CHANNELS)[number]["id"];

export function orderChannels(selected: string[]): string[] {
  const chosen = selected.filter((id) => APPLY_CHANNELS.some((channel) => channel.id === id));
  const rest = APPLY_CHANNELS.map((channel) => channel.id).filter((id) => !chosen.includes(id));
  return [...chosen, ...rest];
}

export function channelPlaceholder(id: string): string {
  return APPLY_CHANNELS.find((channel) => channel.id === id)?.placeholder ?? "https://";
}

export function missingChannelLinks(channels: string[], links: Record<string, string>): string[] {
  return channels.filter((id) => !(links[id] ?? "").trim());
}

export function channelHref(raw: string): string {
  const value = raw.trim();
  if (!value) return "";
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

export function channelLinkEntries(
  channels: string[],
  profileLink: string,
): { channel: string; url: string }[] {
  const links = parseProfileLinks(profileLink);
  return channels.map((channel) => ({
    channel,
    url: links[channel] ?? "",
  }));
}

export function parseProfileLinks(raw: string): Record<string, string> {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("{")) return {};
  try {
    const value = JSON.parse(trimmed) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const links: Record<string, string> = {};
    for (const [key, item] of Object.entries(value)) {
      if (typeof item === "string" && item.trim()) links[key] = item.trim();
    }
    return links;
  } catch {
    return {};
  }
}

export function formatChannelLinks(
  channels: string[],
  profileLink: string,
  label: (channel: string) => string,
): string {
  const links = parseProfileLinks(profileLink);
  if (channels.length === 0) return "";
  return channels
    .map((channel) => {
      const name = label(channel);
      const url = links[channel];
      return url ? `${name}: ${url}` : name;
    })
    .join("\n");
}
