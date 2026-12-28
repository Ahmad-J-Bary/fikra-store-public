import { AppLink, useAppNavigate, useAppLocation } from "@/shared/navigation";
import {
  ArrowLeft,
  Heart,
  Menu,
  MessageCircle,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  Store,
  User,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { SocialGlyph } from "../SocialIcons";
import { SocialLinks } from "../SocialBar";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { STORE } from "@/shared/lib/store-config";
import { waLink } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { mediaUrl } from "@/shared/lib/api";
import { cartLineKey } from "@/app/contexts/model";
import { QtyStepper } from "@/shared/kit";
import { ProductArt } from "../ProductArt";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/shared/ui/sheet";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { CouponBox } from "../CouponBox";
import { isFikraBrandChrome } from "@/shared/lib/palettes";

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
    if (header) src = darkMode ? LOGO_LIGHT_SRC : LOGO_DARK_SRC;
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

export function Logo({ compact, header }: { compact?: boolean; header?: boolean }) {
  const app = useApp();
  const lang = app.lang;
  const isBrand = isFikraBrandChrome(app.theme.palette);
  const darkMode = app.theme.mode === "dark";
  // Header sits on an inverted surface for the brand theme, so its logo flips.
  const brandSrc = isBrand
    ? header
      ? darkMode
        ? LOGO_LIGHT_SRC
        : LOGO_DARK_SRC
      : LOGO_DARK_SRC
    : LOGO_SRC;
  const src = app.settings.logo || brandSrc;
  return (
    <AppLink
      href="/"
      className="flex items-center gap-2.5 rounded-xl"
      aria-label={app.settings.storeName}
    >
      {isBrand ? (
        <img
          src={src}
          alt={app.settings.storeName}
          className="size-11 shrink-0 object-contain"
          style={{ aspectRatio: "1 / 1", objectFit: "contain", maxHeight: "100%" }}
        />
      ) : header ? (
        <img
          src={src}
          alt={app.settings.storeName}
          className="size-11 shrink-0 object-contain"
          style={{ aspectRatio: "1 / 1", objectFit: "contain", maxHeight: "100%" }}
        />
      ) : (
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center overflow-hidden rounded-[30%]",
            LOGO_TILE,
          )}
        >
          <img
            src={src}
            alt={app.settings.storeName}
            className="size-[78%] object-contain"
            style={{ aspectRatio: "1 / 1", objectFit: "contain", maxHeight: "100%" }}
          />
        </span>
      )}
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block max-w-24 truncate text-base font-black tracking-tight sm:max-w-32 lg:max-w-none">
            {app.settings.storeName}
          </span>
        </span>
      )}
    </AppLink>
  );
}
