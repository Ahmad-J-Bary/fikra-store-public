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
import { SearchField } from "./search-field";
import { ModeToggle } from "./mode-toggle";
import { CurrencySwitch } from "./currency-switch";
import { useActiveNav } from "./use-active-nav";
import { menuTabClass } from "./chrome-styles";


export function MenuDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const app = useApp();
  const { t } = app;
  const active = useActiveNav();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={app.isRtl ? "right" : "left"}
        className="w-[86%] max-w-xs overflow-y-auto"
      >
        <SheetHeader>
          <SheetTitle>{t("store.menu")}</SheetTitle>
        </SheetHeader>
        <div className="grid gap-1 px-4 pb-6">
          <div className="mb-2">
            <SearchField onDone={() => onOpenChange(false)} />
          </div>
          <Link
            to="/"
            onClick={() => onOpenChange(false)}
            className={menuTabClass(active.home)}
            aria-current={active.home ? "page" : undefined}
          >
            {t("store.tabHome")}
          </Link>
          <Link
            to="/shop"
            onClick={() => onOpenChange(false)}
            className={menuTabClass(active.shopAll)}
            aria-current={active.shopAll ? "page" : undefined}
          >
            {t("store.shopAll")}
          </Link>
          <Link
            to="/categories"
            onClick={() => onOpenChange(false)}
            className={menuTabClass(active.categories)}
            aria-current={active.categories ? "page" : undefined}
          >
            {t("store.categories")}
          </Link>
          <Link
            to="/shop"
            search={{ offers: true }}
            onClick={() => onOpenChange(false)}
            className={menuTabClass(active.offers)}
            aria-current={active.offers ? "page" : undefined}
          >
            {t("store.offers")}
          </Link>

          <p className="px-2 pt-3 text-xs font-black uppercase tracking-wide text-muted-foreground">
            {t("store.account")}
          </p>
          <Link
            to="/favorites"
            onClick={() => onOpenChange(false)}
            className="rounded-xl px-3 py-2.5 font-bold hover:bg-muted"
          >
            {t("store.favorites")}
          </Link>
          <Link
            to="/account"
            search={{ tab: "profile" }}
            onClick={() => onOpenChange(false)}
            className="rounded-xl px-3 py-2.5 font-bold hover:bg-muted"
          >
            {t("store.account")}
          </Link>
          <p className="px-2 pt-3 text-xs font-black uppercase tracking-wide text-muted-foreground">
            {t("store.support")}
          </p>
          <Link
            to="/about"
            onClick={() => onOpenChange(false)}
            className="rounded-xl px-3 py-2.5 font-bold hover:bg-muted"
          >
            {t("content.aboutTitle")}
          </Link>
          <Link
            to="/contact"
            onClick={() => onOpenChange(false)}
            className="rounded-xl px-3 py-2.5 font-bold hover:bg-muted"
          >
            {t("content.contactTitle")}
          </Link>
          <div className="mt-3 flex items-center gap-2">
            <ModeToggle />
            <CurrencySwitch />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
