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
import { Logo } from "./brand";


export function Footer() {
  const app = useApp();
  const { t } = app;
  const year = new Date().getFullYear();
  return (
    <footer
      data-chrome
      className="mt-16 bg-ink text-ink-foreground dark:bg-card dark:text-foreground"
    >
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="grid gap-3">
          <Logo />
          <p className="max-w-xs text-sm opacity-80">{STORE.tagline.ar}</p>
          <div className="mt-1 text-ink-foreground dark:text-foreground">
            <SocialLinks variant="footer" />
          </div>
        </div>

        <nav aria-label={t("store.quickLinks")} className="grid content-start gap-2 text-sm">
          <p className="font-extrabold">{t("store.quickLinks")}</p>
          <AppLink href="/shop" className="opacity-80 hover:opacity-100">
            {t("store.shopAll")}
          </AppLink>
          <AppLink href="/shop?offers=true" className="opacity-80 hover:opacity-100">
            {t("store.offers")}
          </AppLink>
          <AppLink href="/favorites" className="opacity-80 hover:opacity-100">
            {t("store.favorites")}
          </AppLink>
          <AppLink href="/account?tab=orders" className="opacity-80 hover:opacity-100">
            {t("account.orders")}
          </AppLink>
          <AppLink href="/about" className="opacity-80 hover:opacity-100">
            {t("content.aboutTitle")}
          </AppLink>
          {app.sessionChecked && !app.blocksMarketerJoin && (
            <AppLink href="/marketer" className="opacity-80 hover:opacity-100">
              {t("footer.joinMarketer")}
            </AppLink>
          )}
          {app.sessionChecked && !app.marketerSignedIn && (
            <AppLink href="/merchant" className="opacity-80 hover:opacity-100">
              {t("footer.joinMerchant")}
            </AppLink>
          )}
        </nav>

        <div className="grid content-start gap-2 text-sm">
          <p className="font-extrabold">{t("footer.locationHours")}</p>
          <p className="opacity-80">
            {t("content.address")}:{" "}
            <a
              href={STORE.location.mapUrl}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-current/30 underline-offset-4 hover:opacity-100 hover:decoration-current"
            >
              {app.settings.address}
            </a>
          </p>
          <p className="opacity-80">
            {t("store.hours")}: {app.settings.hours}
          </p>
        </div>

        <div className="grid content-start gap-2 text-sm">
          <p className="font-extrabold">{t("store.support")}</p>
          <AppLink href="/contact" className="opacity-80 hover:opacity-100">
            {t("content.contactTitle")}
          </AppLink>
          <AppLink href="/terms" className="opacity-80 hover:opacity-100">
            {t("content.termsTitle")}
          </AppLink>
          <AppLink href="/privacy" className="opacity-80 hover:opacity-100">
            {t("content.privacyTitle")}
          </AppLink>
          <p className="mt-2 rounded-xl border border-current/20 p-3 text-xs opacity-80">
            {t("store.footerNote")}
          </p>
        </div>
      </div>
      <div className="border-t border-current/15 px-4 py-4 text-center text-xs opacity-70">
        © {year} {app.settings.storeName}
      </div>
    </footer>
  );
}
