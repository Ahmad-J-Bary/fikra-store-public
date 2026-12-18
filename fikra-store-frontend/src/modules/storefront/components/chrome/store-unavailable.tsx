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

export function StoreUnavailable() {
  const app = useApp();
  const { t } = app;
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="grid size-16 place-items-center rounded-3xl bg-muted">
        <Store className="size-7 text-muted-foreground" aria-hidden />
      </span>
      <h1 className="text-2xl font-black">{t("store.unavailableTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("store.unavailableBody")}</p>
      <a
        href={waLink(t("store.whatsapp"))}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-primary px-5 font-bold text-primary-foreground"
      >
        <MessageCircle className="size-4" aria-hidden />
        {t("store.whatsapp")}
      </a>
    </div>
  );
}
