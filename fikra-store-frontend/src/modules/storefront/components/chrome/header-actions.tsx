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
import { CurrencySwitch } from "./currency-switch";
import { ModeToggle } from "./mode-toggle";
import { iconBtn } from "./chrome-styles";


export function HeaderActions({
  onCart,
  onOpenSearch,
  searchOpen,
}: {
  onCart: () => void;
  onOpenSearch: () => void;
  searchOpen: boolean;
}) {
  const app = useApp();
  const { t } = app;
  return (
    <div className="ms-auto flex shrink-0 items-center gap-1">
      <button
        type="button"
        className={cn(iconBtn, "lg:hidden")}
        aria-label={t("common.search")}
        aria-expanded={searchOpen}
        onClick={onOpenSearch}
      >
        <Search className="size-5" aria-hidden />
      </button>
      <ModeToggle className="max-[420px]:hidden" />
      <div className="hidden xl:block">
        <CurrencySwitch />
      </div>
      <Link
        to="/favorites"
        className={cn(iconBtn, "max-sm:hidden")}
        aria-label={`${t("store.favorites")} (${app.favorites.length})`}
      >
        <Heart className="size-5" aria-hidden />
        {app.favorites.length > 0 && (
          <span className="ltr-iso absolute -inset-e-1 -top-1 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] font-black text-ink-foreground">
            {app.favorites.length}
          </span>
        )}
      </Link>
      <Link
        to="/account"
        search={{ tab: "profile" }}
        className={cn(iconBtn, "max-md:hidden")}
        aria-label={t("store.account")}
      >
        <User className="size-5" aria-hidden />
      </Link>
      <button
        type="button"
        onClick={onCart}
        className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary-hover"
        aria-label={`${t("store.cart")} (${app.cartCount})`}
      >
        <ShoppingBag className="size-5" aria-hidden />
        {app.cartCount > 0 && (
          <span className="ltr-iso absolute -inset-e-1 -top-1 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] font-black text-ink-foreground">
            {app.cartCount}
          </span>
        )}
      </button>
    </div>
  );
}
