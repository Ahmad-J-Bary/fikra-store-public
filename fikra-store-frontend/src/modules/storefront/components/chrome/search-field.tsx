import { useAppNavigate, useAppLocation } from "@/shared/navigation";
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

export function SearchField({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const app = useApp();
  const [value, setValue] = useState("");
  const navigate = useAppNavigate();
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const q = value.trim();
        if (!q) return;
        void navigate(`/search?q=${encodeURIComponent(q)}`);
        onDone?.();
      }}
      className="relative w-full"
    >
      <label className="sr-only" htmlFor="store-search">
        {app.t("common.search")}
      </label>
      <Search
        className="pointer-events-none absolute inset-s-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        id="store-search"
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={app.t("store.searchPlaceholder")}
        className="h-10 w-full rounded-xl border border-transparent bg-surface-muted ps-10 pe-3 text-sm outline-none placeholder:text-muted-foreground transition focus:border-ring/40 focus:bg-surface focus-visible:ring-2 focus-visible:ring-ring/25"
      />
    </form>
  );
}
