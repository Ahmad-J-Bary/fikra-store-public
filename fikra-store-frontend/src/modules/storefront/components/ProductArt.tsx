import type { CSSProperties } from "react";
import { categoryIcon } from "@/modules/storefront/components/categories";
import { mediaUrl } from "@/shared/lib/api";
import type { Product } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";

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
  fit = "cover",
}: {
  product: Product;
  index?: number;
  className?: string;
  iconClass?: string;
  fit?: "cover" | "contain";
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
          alt={product.name.ar || product.name.ar}
          loading="lazy"
          className={cn("size-full", fit === "contain" ? "object-contain" : "object-cover")}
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
        className="art-glow absolute -bottom-10 -inset-s-8 size-40 rounded-full blur-2xl"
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
      <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_1px_1px,currentColor_1px,transparent_0)] bg-size-[18px_18px]" />
    </div>
  );
}
