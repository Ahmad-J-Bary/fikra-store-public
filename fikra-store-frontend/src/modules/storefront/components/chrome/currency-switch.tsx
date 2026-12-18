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

export function CurrencySwitch() {
  const app = useApp();
  if (app.settings.enabledCurrencies.length < 2) return null;
  return (
    <div
      className="inline-flex items-center rounded-xl border bg-surface p-0.5"
      role="group"
      aria-label={app.t("common.currency")}
    >
      {app.settings.enabledCurrencies.map((currency) => (
        <button
          key={currency}
          type="button"
          onClick={() => app.setCurrency(currency)}
          aria-pressed={app.currency === currency}
          className={cn(
            "min-h-8 rounded-lg px-2 text-[11px] font-black transition",
            app.currency === currency
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted",
          )}
        >
          {currency}
        </button>
      ))}
    </div>
  );
}
