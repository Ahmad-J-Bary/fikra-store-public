import { Link2 } from "lucide-react";
import { mediaUrl } from "@/shared/lib/api";
import type { SocialChannel, SocialLink } from "@/shared/lib/socials";
import { cn } from "@/shared/lib/utils";

/**
 * Colored app icons, the same artwork the reference store uses.
 * Each one carries its own background, so dark mode changes nothing inside it.
 */
const BRAND_IMAGES: Record<Exclude<SocialChannel, "custom">, string> = {
  whatsapp: "/social/whatsapp.webp",
  instagram: "/social/instagram.webp",
  facebook: "/social/facebook.webp",
  tiktok: "/social/tiktok.webp",
  telegram: "/social/telegram.webp",
};

/** The brand mark of a built-in channel. */
export function SocialGlyph({
  channel,
  className,
}: {
  channel: Exclude<SocialChannel, "custom">;
  className?: string | undefined;
}) {
  return (
    <img
      src={BRAND_IMAGES[channel]}
      alt=""
      loading="lazy"
      className={cn("size-6 object-contain", className)}
    />
  );
}

/** Brand mark, or the uploaded logo of a custom channel. */
export function SocialMark({
  link,
  className,
}: {
  link: SocialLink;
  className?: string | undefined;
}) {
  if (link.channel === "custom") {
    return link.icon ? (
      <img
        src={mediaUrl(link.icon) ?? link.icon}
        alt=""
        className={cn("size-6 object-contain", className)}
      />
    ) : (
      <Link2 className={cn("size-6 text-current", className)} aria-hidden />
    );
  }
  return <SocialGlyph channel={link.channel} className={className} />;
}
