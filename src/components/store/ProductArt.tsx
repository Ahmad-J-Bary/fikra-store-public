import { Battery, Headphones, Home, Lamp, Sparkles, Watch, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { mediaUrl } from "@/lib/api";
import type { Product } from "@/lib/mock";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  audio: Headphones,
  watches: Watch,
  home: Home,
  charging: Battery,
  gadgets: Sparkles,
  lighting: Lamp,
};

export const categoryIcon = (slug: string): LucideIcon => icons[slug] ?? Sparkles;

/** Hue pair handed to the artwork gradients in `styles.css`. */
const artVars = (hue: number, second: number): CSSProperties =>
  ({ "--art-hue": hue, "--art-hue-2": second }) as CSSProperties;

/**
 * Placeholder artwork: generated gradients + an outline glyph.
 * No brand imagery, no copyrighted photos.
 * The gradient itself lives in CSS so it follows the store light/dark theme.
 */
export function ProductArt({
  product,
  index = 0,
  className,
  iconClass = "size-16",
}: {
  product: Product;
  index?: number;
  className?: string;
  iconClass?: string;
}) {
  const Icon = categoryIcon(product.category);
  const image = mediaUrl(product.images?.[index] ?? product.images?.[0]);
  const hue = product.hues[index % Math.max(1, product.hues.length)] ?? 140;
  const second = product.hues[(index + 1) % Math.max(1, product.hues.length)] ?? hue + 40;
  const soldOut = product.availability === "soldout";
  if (image) {
    return (
      <div
        className={cn(
          "relative aspect-square overflow-hidden bg-surface-3",
          soldOut && "opacity-60 grayscale",
          className,
        )}
      >
        <img
          src={image}
          alt={product.name.en || product.name.ar}
          loading="lazy"
          className="size-full object-cover"
        />
      </div>
    );
  }
  return (
    <div
      style={artVars(hue, second)}
      className={cn(
        "relative grid aspect-square place-items-center overflow-hidden bg-surface-3",
        soldOut && "opacity-60 grayscale",
        className,
      )}
    >
      <div aria-hidden className="art-surface absolute inset-0" />
      <div
        aria-hidden
        className="art-glow absolute -bottom-10 -start-8 size-40 rounded-full blur-2xl"
      />
      <Icon className={cn("relative text-foreground/70", iconClass)} strokeWidth={1.2} />
    </div>
  );
}

export function BannerArt({ hue, className }: { hue: number; className?: string }) {
  return (
    <div
      className={cn("relative overflow-hidden", className)}
      aria-hidden
      style={artVars(hue, hue + 40)}
    >
      <div className="art-banner absolute inset-0" />
      <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_1px_1px,currentColor_1px,transparent_0)] [background-size:18px_18px]" />
    </div>
  );
}
