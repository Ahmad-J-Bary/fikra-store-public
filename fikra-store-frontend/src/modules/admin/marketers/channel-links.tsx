import { ExternalLink } from "lucide-react";
import { SocialGlyph } from "@/modules/storefront/components/SocialIcons";
import { channelHref, channelLinkEntries, parseProfileLinks } from "@/shared/lib/marketer-channels";

function ChannelMark({ id }: { id: string }) {
  if (
    id === "instagram" ||
    id === "tiktok" ||
    id === "facebook" ||
    id === "whatsapp" ||
    id === "telegram"
  ) {
    return <SocialGlyph channel={id} className="size-4" />;
  }
  return null;
}

export function ChannelLinks({
  channels,
  profileLink,
  label,
  emptyLabel,
  linkLabel,
}: {
  channels: string[];
  profileLink: string;
  label: (channel: string) => string;
  emptyLabel: string;
  linkLabel: string;
}) {
  if (channels.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }
  const entries = channelLinkEntries(channels, profileLink);
  const legacy = Object.keys(parseProfileLinks(profileLink)).length === 0 ? profileLink.trim() : "";
  return (
    <div className="grid gap-1.5">
      <ul className="grid gap-1.5">
        {entries.map((entry) => {
          const href = channelHref(entry.url);
          return (
            <li
              key={entry.channel}
              className="flex min-w-0 items-center gap-2 rounded-xl border bg-surface px-2 py-1.5"
            >
              <ChannelMark id={entry.channel} />
              <span className="shrink-0 text-xs font-bold">{label(entry.channel)}</span>
              {href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="ltr-iso ms-auto flex min-w-0 items-center gap-1 truncate text-xs font-bold text-primary underline-offset-2 hover:underline"
                >
                  <span className="truncate">{entry.url}</span>
                  <ExternalLink className="size-3 shrink-0" aria-hidden />
                </a>
              ) : null}
            </li>
          );
        })}
      </ul>
      {legacy ? (
        <a
          href={channelHref(legacy)}
          target="_blank"
          rel="noreferrer"
          className="ltr-iso flex min-w-0 items-center gap-1 truncate text-xs font-bold text-primary underline-offset-2 hover:underline"
        >
          <span className="shrink-0 text-muted-foreground">{linkLabel}:</span>
          <span className="truncate">{legacy}</span>
          <ExternalLink className="size-3 shrink-0" aria-hidden />
        </a>
      ) : null}
    </div>
  );
}
