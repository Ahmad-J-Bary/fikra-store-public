import { AppLink } from "@/shared/navigation";
import { useState } from "react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { Logo } from "./brand";
import { SearchField } from "./search-field";
import { HeaderActions } from "./header-actions";
import { useActiveNav } from "./use-active-nav";
import { navActive, navBase, navIdle } from "./chrome-styles";
import {
  isFikraBrandChrome,
  paletteTokens,
  readableInk,
  resolveThemeColors,
} from "@/shared/lib/palettes";

export function Header() {
  const app = useApp();
  const { t } = app;

  const isBrand = isFikraBrandChrome(app.theme.palette);
  const palette = app.theme.palette === "brand2" ? "brand2" : "brand";
  // The brand header looks the same in both modes, so its buttons and active
  // tab take the light-mode palette colours in dark mode too.
  const lightTokens = paletteTokens(palette, "light");
  const lightPrimary = resolveThemeColors(palette, "light", app.theme.colorsLight).primary;

  const headerClass = isBrand
    ? "fikra-bag-body relative z-20 bg-[var(--brand-header-bg)] text-[var(--brand-header-fg)]"
    : "sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm";

  const headerStyle = {
    "--header-surface": isBrand ? "var(--brand-header-bg)" : "var(--background)",
    ...(isBrand
      ? {
          "--muted-foreground": "var(--brand-header-muted)",
          "--foreground": "var(--brand-header-fg)",
          "--border": "var(--brand-header-border)",
          "--muted": "var(--brand-header-soft)",
          "--surface": "var(--brand-header-surface)",
          "--surface-muted": "var(--brand-header-surface-muted)",
          "--input": "var(--brand-header-input)",
          "--card": "var(--brand-header-surface)",
          "--primary": lightPrimary,
          "--primary-foreground": readableInk(lightPrimary, lightTokens.brandInk),
          "--ring": lightTokens.softInk,
        }
      : {}),
  } as React.CSSProperties;

  const [searchOpen, setSearchOpen] = useState(false);
  const active = useActiveNav();

  const tabClass = (isActive: boolean) => cn(navBase, isActive ? navActive : navIdle);

  return (
    <header data-chrome data-store-header className={headerClass} style={headerStyle}>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-1.5 px-3 sm:gap-2 sm:px-4 md:h-18.5 lg:gap-3">
        <Logo header />

        <nav
          aria-label={t("store.menu")}
          className="hidden min-w-0 items-center gap-1 md:flex lg:gap-1.5"
        >
          <AppLink
            href="/"
            className={tabClass(active.home)}
            aria-current={active.home ? "page" : undefined}
          >
            {t("store.tabHome")}
          </AppLink>

          <AppLink
            href="/shop"
            activeOptions={{ exact: true, includeSearch: true }}
            className={tabClass(active.shopAll)}
            aria-current={active.shopAll ? "page" : undefined}
          >
            {t("store.shopAll")}
          </AppLink>

          <AppLink
            href="/categories"
            className={tabClass(active.categories)}
            aria-current={active.categories ? "page" : undefined}
          >
            {t("store.categories")}
          </AppLink>

          <AppLink
            href="/shop?offers=true"
            className={tabClass(active.offers)}
            aria-current={active.offers ? "page" : undefined}
          >
            {t("store.offers")}
          </AppLink>
        </nav>

        <div className="ms-auto hidden min-w-0 max-w-md flex-1 lg:block">
          <SearchField />
        </div>

        <HeaderActions
          onOpenSearch={() => setSearchOpen((value) => !value)}
          searchOpen={searchOpen}
        />
      </div>

      {searchOpen && (
        <div className="border-t px-3 py-2 lg:hidden">
          <SearchField autoFocus onDone={() => setSearchOpen(false)} />
        </div>
      )}
    </header>
  );
}
