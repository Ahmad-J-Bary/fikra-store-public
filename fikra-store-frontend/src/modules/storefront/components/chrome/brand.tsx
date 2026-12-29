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
import {
  BrandMark,
  LOGO_DARK_SRC,
  LOGO_LIGHT_SRC,
  LOGO_SRC,
  LOGO_TILE,
} from "@/shared/brand/BrandMark";

export { BrandMark, LOGO_DARK_SRC, LOGO_LIGHT_SRC, LOGO_SRC, LOGO_TILE };


export function Logo({ compact, header }: { compact?: boolean; header?: boolean }) {
  const app = useApp();
  const lang = app.lang;
  const isBrand = isFikraBrandChrome(app.theme.palette);
  // The brand header keeps the same dark surface in both modes, so the same
  // light-handle logo is used in light and dark.
  const brandSrc = isBrand ? LOGO_DARK_SRC : LOGO_SRC;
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
