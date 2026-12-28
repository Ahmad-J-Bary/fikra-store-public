import { Monitor, Moon, Save, Smartphone, Sun, Tablet, Undo2 } from "lucide-react";
import { useState } from "react";
import type { CSSProperties } from "react";
import { toast } from "sonner";
import { useApp, type Theme } from "@/shared/lib/app-state";
import { themePreset } from "@/shared/lib/app-types";
import { DEFAULT_THEME } from "@/shared/lib/app-types";
import { contrastRatio, readableOn } from "@/shared/lib/contrast";
import {
  PALETTE_KEYS,
  isFikraBrandChrome,
  paletteColors,
  paletteTokens,
  storeThemeStyle,
} from "@/shared/lib/palettes";
import type { Mode, Palette as PaletteName } from "@/shared/lib/palettes";
import { AdminShell } from "@/modules/admin/AdminShell";
import { ProductCard } from "@/modules/storefront/components/ProductCard";
import { BrandMark } from "@/modules/storefront/components/Chrome";
import { cn } from "@/shared/lib/utils";

export const colorKeys = ["primary", "secondary", "accent", "background", "text"] as const;
export const paletteKeys: Record<PaletteName, string> = {
  brand: "appearance.paletteBrand",
  brand2: "appearance.paletteBrand2",
};

function previewBagHeaderClass(palette: PaletteName, mode: Mode) {
  if (palette === "brand") {
    return mode === "dark" ? "bg-[#F7F7F3] text-[#1E1E1C]" : "bg-[#1E1E1C] text-white";
  }
  if (palette === "brand2") {
    return mode === "dark" ? "bg-[#EDE6F4] text-[#2A1538]" : "bg-[#5E2590] text-white";
  }
  return "bg-surface";
}

export function Group({
  title,
  children,
  hint,
}: {
  title: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <details open className="group rounded-2xl border bg-card">
      <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-black">
        {title}
        <span className="text-[10px] font-bold text-muted-foreground group-open:hidden">+</span>
        <span className="hidden text-[10px] font-bold text-muted-foreground group-open:inline">
          −
        </span>
      </summary>
      <div className="grid gap-2 px-3 pb-3">
        {hint && <p className="px-1 text-[11px] text-muted-foreground">{hint}</p>}
        {children}
      </div>
    </details>
  );
}

export function DraftPreview({
  theme,
  page,
  device,
}: {
  theme: Theme;
  page: "home" | "shop" | "product" | "cart" | "checkout";
  device: "mobile" | "tablet" | "desktop";
}) {
  const app = useApp();
  const { t } = app;
  const products = app.activeProducts.slice(0, 2);
  const width = device === "mobile" ? 360 : device === "tablet" ? 720 : 1000;
  const style = storeThemeStyle(theme) as CSSProperties;

  return (
    <div
      data-mode={theme.mode}
      data-preset={themePreset(theme)}
      style={style}
      className="mx-auto overflow-hidden rounded-2xl border bg-background text-foreground shadow-card"
      aria-label={t("appearance.preview")}
    >
      <div style={{ maxWidth: width }} className="mx-auto">
        <div
          className={cn(
            "flex items-center gap-2 border-b px-3 py-2",
            previewBagHeaderClass(theme.palette, theme.mode),
          )}
        >
          <BrandMark
            className="size-8"
            palette={theme.palette}
            mode={theme.mode}
            header={isFikraBrandChrome(theme.palette)}
          />
          <span className="text-xs font-black">{t("app.name")}</span>
          <span className="ms-auto flex gap-1 overflow-hidden">
            {app.categories.slice(0, 4).map((category) => (
              <span
                key={category.slug}
                className="truncate rounded-full bg-secondary px-2 py-1 text-[9px] font-bold"
              >
                {category.name.ar}
              </span>
            ))}
          </span>
        </div>

        <div className="p-3">
          <p className="mb-2 text-[10px] font-bold text-muted-foreground">
            {t(
              page === "home"
                ? "appearance.pageHome"
                : page === "shop"
                  ? "appearance.pageShop"
                  : page === "product"
                    ? "appearance.pageProduct"
                    : page === "cart"
                      ? "appearance.pageCart"
                      : "appearance.pageCheckout",
            )}
          </p>

          <div className="grid gap-2">
            <div className="flex items-center justify-between rounded-xl border bg-card p-3">
              <div>
                <p className="text-[13px] font-black">{t("home.hero1Title").split("\n")[0]}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">{t("home.hero1Body")}</p>
              </div>
              <span className="inline-block rounded-lg bg-primary px-3 py-1.5 text-[10px] font-bold text-primary-foreground">
                {t("home.shopNow")}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {products.map((product) => (
                <div key={product.id} className="pointer-events-none">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

