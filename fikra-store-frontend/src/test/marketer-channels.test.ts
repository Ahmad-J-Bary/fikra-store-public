import { describe, expect, it } from "vitest";
import {
  APPLY_CHANNELS,
  channelHref,
  channelPlaceholder,
  formatChannelLinks,
  missingChannelLinks,
  orderChannels,
  parseProfileLinks,
} from "@/shared/lib/marketer-channels";

describe("marketer apply channels", () => {
  it("lists telegram and drops snapchat and website", () => {
    expect(APPLY_CHANNELS.map((channel) => channel.id)).toEqual([
      "instagram",
      "tiktok",
      "facebook",
      "whatsapp",
      "telegram",
      "other",
    ]);
  });

  it("moves selected channels to the top in the order they were chosen", () => {
    expect(orderChannels(["facebook", "telegram"])).toEqual([
      "facebook",
      "telegram",
      "instagram",
      "tiktok",
      "whatsapp",
      "other",
    ]);
  });

  it("gives facebook the people placeholder", () => {
    expect(channelPlaceholder("facebook")).toBe("https://www.facebook.com/people");
    expect(channelPlaceholder("telegram")).toBe("https://t.me/");
  });

  it("reads a per-channel JSON map and ignores a legacy single link", () => {
    expect(parseProfileLinks('{"facebook":"https://www.facebook.com/people"}')).toEqual({
      facebook: "https://www.facebook.com/people",
    });
    expect(parseProfileLinks("instagram.com/test")).toEqual({});
  });

  it("shows each channel with its stored link", () => {
    expect(
      formatChannelLinks(
        ["facebook", "telegram"],
        '{"facebook":"https://www.facebook.com/people","telegram":"https://t.me/fikra"}',
        (channel) => channel,
      ),
    ).toBe("facebook: https://www.facebook.com/people\ntelegram: https://t.me/fikra");
  });

  it("requires a link for every selected channel", () => {
    expect(missingChannelLinks(["facebook", "telegram"], { facebook: "https://x" })).toEqual([
      "telegram",
    ]);
    expect(
      missingChannelLinks(["facebook"], { facebook: "https://www.facebook.com/people" }),
    ).toEqual([]);
  });

  it("opens a bare host as https", () => {
    expect(channelHref("instagram.com/test")).toBe("https://instagram.com/test");
    expect(channelHref("https://t.me/fikra")).toBe("https://t.me/fikra");
  });
});
