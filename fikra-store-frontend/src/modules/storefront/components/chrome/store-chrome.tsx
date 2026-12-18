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
import { Header } from "./header";
import { StoreUnavailable } from "./store-unavailable";
import { Footer } from "./footer";
import { CartDrawer } from "./cart-drawer";
import { MenuDrawer } from "./menu-drawer";


export function StoreChrome({ children }: { children: ReactNode }) {
  const app = useApp();
  const { t } = app;
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  if (app.storeStatus === "unavailable") {
    return (
      <div>
        <Header onCart={() => setCartOpen(true)} onMenu={() => setMenuOpen(true)} />
        <StoreUnavailable />
        <Footer />
        <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
        <MenuDrawer open={menuOpen} onOpenChange={setMenuOpen} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      {!announcementDismissed && (
        <div data-chrome className="relative bg-ink text-ink-foreground">
          <p className="mx-auto max-w-7xl px-10 py-1.5 text-center text-[11px] font-bold sm:text-xs">
            {t("store.announcement")}
          </p>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label={t("store.dismiss")}
            className="absolute inset-e-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full hover:bg-current/10"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}

      <Header onCart={() => setCartOpen(true)} onMenu={() => setMenuOpen(true)} />

      {app.storeStatus === "paused" && (
        <div role="status" className="border-b bg-warning-soft text-warning">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2 text-xs font-bold">
            <span className="rounded-full bg-warning px-2 py-0.5 text-[10px] font-black text-on-warning">
              {t("demo.paused")}
            </span>
            {t("store.pausedBody")}
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>

      <Footer />

      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
      <MenuDrawer open={menuOpen} onOpenChange={setMenuOpen} />

      {app.settings.floatingWhatsapp && (
        <a
          data-chrome
          href={waLink(t("store.whatsapp"))}
          target="_blank"
          rel="noreferrer"
          aria-label={t("store.whatsappFab")}
          title={t("store.whatsappFab")}
          className="group fixed bottom-4 inset-e-3 z-40 block drop-shadow-[0_6px_14px_rgba(0,0,0,0.28)] motion-safe:animate-fab hover:paused"
        >
          <SocialGlyph
            channel="whatsapp"
            className="size-14 transition-transform duration-200 group-hover:scale-110"
          />
        </a>
      )}
    </div>
  );
}
