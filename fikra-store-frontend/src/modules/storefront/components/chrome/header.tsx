import { AppLink } from "@/shared/navigation";
import { useState } from "react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { Logo } from "./brand";
import { SearchField } from "./search-field";
import { HeaderActions } from "./header-actions";
import { useActiveNav } from "./use-active-nav";
import { navActive, navBase, navIdle } from "./chrome-styles";

export function Header() {
  const app = useApp();
  const { t } = app;
  const isBrand = app.theme.palette === "brand";
  const darkMode = app.theme.mode === "dark";
  const headerClass = isBrand
    ? darkMode
      ? "sticky top-0 z-40 border-b bg-[#F7F7F3] backdrop-blur-xl text-[#1E1E1C]"
      : "sticky top-0 z-40 border-b bg-[#1E1E1C] backdrop-blur-xl text-white"
    : "sticky top-0 z-40 border-b bg-background/85 backdrop-blur-xl";
  const headerStyle = {
    "--header-surface": isBrand ? (darkMode ? "#F7F7F3" : "#1E1E1C") : "var(--background)",
    ...(isBrand
      ? darkMode
        ? {
            "--muted-foreground": "rgba(30,30,28,0.65)",
            "--foreground": "#1E1E1C",
            "--border": "rgba(0,0,0,0.12)",
            "--muted": "rgba(0,0,0,0.06)",
            "--surface": "rgba(255,255,255,0.9)",
            "--surface-muted": "rgba(0,0,0,0.05)",
            "--input": "rgba(0,0,0,0.08)",
            "--card": "rgba(255,255,255,0.9)",
          }
        : {
            "--muted-foreground": "rgba(255,255,255,0.72)",
            "--foreground": "#FFFFFF",
            "--border": "rgba(255,255,255,0.12)",
            "--muted": "rgba(255,255,255,0.10)",
            "--surface": "rgba(255,255,255,0.08)",
            "--surface-muted": "rgba(255,255,255,0.12)",
            "--input": "rgba(255,255,255,0.15)",
            "--card": "rgba(255,255,255,0.08)",
          }
      : {}),
  } as React.CSSProperties;
  const [searchOpen, setSearchOpen] = useState(false);
  const active = useActiveNav();
  const tabClass = (isActive: boolean) => cn(navBase, isActive ? navActive : navIdle);

  return (
    <header data-chrome className={headerClass} style={headerStyle}>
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
