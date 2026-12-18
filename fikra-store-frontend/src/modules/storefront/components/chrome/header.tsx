import { Link, useLocation, useNavigate } from "@tanstack/react-router";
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
import { Logo } from "./brand";
import { SearchField } from "./search-field";
import { HeaderActions } from "./header-actions";
import { useActiveNav } from "./use-active-nav";
import { iconBtn, navActive, navBase, navIdle } from "./chrome-styles";


export function Header({ onCart, onMenu }: { onCart: () => void; onMenu: () => void }) {
  const app = useApp();
  const { t } = app;
  const isBrand = app.theme.palette === "brand";
  const darkMode = app.theme.mode === "dark";
  const headerClass = isBrand
    ? darkMode
      ? "sticky top-0 z-40 border-b bg-[#F7F7F3] backdrop-blur-xl text-[#1E1E1C]"
      : "sticky top-0 z-40 border-b bg-[#1E1E1C] backdrop-blur-xl text-white"
    : "sticky top-0 z-40 border-b bg-background/85 backdrop-blur-xl";
  const headerStyle = isBrand
    ? darkMode
      ? ({
          "--muted-foreground": "rgba(30,30,28,0.65)",
          "--foreground": "#1E1E1C",
          "--border": "rgba(0,0,0,0.12)",
          "--muted": "rgba(0,0,0,0.06)",
          "--surface": "rgba(255,255,255,0.9)",
          "--surface-muted": "rgba(0,0,0,0.05)",
          "--input": "rgba(0,0,0,0.08)",
          "--card": "rgba(255,255,255,0.9)",
        } as React.CSSProperties)
      : ({
          "--muted-foreground": "rgba(255,255,255,0.72)",
          "--foreground": "#FFFFFF",
          "--border": "rgba(255,255,255,0.12)",
          "--muted": "rgba(255,255,255,0.10)",
          "--surface": "rgba(255,255,255,0.08)",
          "--surface-muted": "rgba(255,255,255,0.12)",
          "--input": "rgba(255,255,255,0.15)",
          "--card": "rgba(255,255,255,0.08)",
        } as React.CSSProperties)
    : undefined;
  const [searchOpen, setSearchOpen] = useState(false);
  const active = useActiveNav();
  const tabClass = (isActive: boolean) => cn(navBase, isActive ? navActive : navIdle);

  return (
    <header data-chrome className={headerClass} style={headerStyle}>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-1.5 px-3 sm:gap-2 sm:px-4 md:h-18.5 lg:gap-3">
        <button
          type="button"
          className={cn(iconBtn, "md:hidden")}
          aria-label={t("store.menu")}
          onClick={onMenu}
        >
          <Menu className="size-5" aria-hidden />
        </button>
        <Logo header />
        <nav
          aria-label={t("store.menu")}
          className="hidden min-w-0 items-center gap-1 md:flex lg:gap-1.5"
        >
          <Link
            to="/"
            className={tabClass(active.home)}
            aria-current={active.home ? "page" : undefined}
          >
            {t("store.tabHome")}
          </Link>
          <Link
            to="/shop"
            activeOptions={{ exact: true, includeSearch: true }}
            className={tabClass(active.shopAll)}
            aria-current={active.shopAll ? "page" : undefined}
          >
            {t("store.shopAll")}
          </Link>
          <Link
            to="/categories"
            className={tabClass(active.categories)}
            aria-current={active.categories ? "page" : undefined}
          >
            {t("store.categories")}
          </Link>
          <Link
            to="/shop"
            search={{ offers: true }}
            className={tabClass(active.offers)}
            aria-current={active.offers ? "page" : undefined}
          >
            {t("store.offers")}
          </Link>
        </nav>
        <div className="ms-auto hidden min-w-0 max-w-md flex-1 lg:block">
          <SearchField />
        </div>
        <HeaderActions
          onCart={onCart}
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
