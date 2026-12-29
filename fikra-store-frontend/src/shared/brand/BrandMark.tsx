import { useApp } from "@/shared/lib/app-state";
import { isFikraBrandChrome } from "@/shared/lib/palettes";
import { cn } from "@/shared/lib/utils";

/** The store logo. One file in `public/` so the header, the admin pages and the
 * invoice all show the same brand. */
export const LOGO_SRC = "/logo.png";
export const LOGO_LIGHT_SRC = "/logo-light.png";
export const LOGO_DARK_SRC = "/logo-dark.png";

/** Dark tile behind the logo, so the lime bag reads the same on light and dark
 * pages. `--ink` is the store's near-black green and never follows the palette. */
export const LOGO_TILE = "bg-logo-tile shadow-card ring-1 ring-black/10 dark:ring-white/20";

export function BrandMark({
  className = "size-9",
  header = false,
  onLight = false,
  palette,
  mode,
}: {
  className?: string;
  header?: boolean;
  onLight?: boolean;
  palette?: string;
  mode?: string;
}) {
  const app = useApp();
  const resolvedPalette = palette ?? app.theme.palette;
  const resolvedMode = mode ?? app.theme.mode;
  const isBrand = isFikraBrandChrome(resolvedPalette);
  const darkMode = resolvedMode === "dark";
  let src = LOGO_SRC;
  if (isBrand) {
    if (header) src = LOGO_DARK_SRC;
    else if (onLight) src = LOGO_LIGHT_SRC;
    else src = darkMode ? LOGO_DARK_SRC : LOGO_LIGHT_SRC;
  }
  if (isBrand) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden
        className={cn("shrink-0 object-contain", className)}
        style={{ aspectRatio: "1 / 1", objectFit: "contain", maxHeight: "100%" }}
      />
    );
  }
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-[30%]",
        LOGO_TILE,
        className,
      )}
    >
      <img
        src={src}
        alt=""
        aria-hidden
        className="size-[78%] object-contain"
        style={{ aspectRatio: "1 / 1", objectFit: "contain", maxHeight: "100%" }}
      />
    </span>
  );
}
