import {
  Ban,
  Boxes,
  Check,
  CircleMinus,
  ImagePlus,
  Info,
  Package,
  Play,
  Sparkles,
  Tags,
  Truck,
  Upload,
  Video,
  Wallet,
  X,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { mediaUrl } from "@/shared/lib/api";
import { currencySymbol, formatMoneyLabel } from "@/shared/lib/format";
import type { Availability, Discount, Product, ProductStatus } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { ConfirmDialog, Field } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { AdminSheet, PanelSection, SwitchRow } from "@/modules/admin/panels";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Switch } from "@/shared/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
interface FormState {
  images: string[];
  videoUrl: string;
  name: string;
  description: string;
  category: string;
  price: string;
  halfWholesalePrice: string;
  wholesalePrice: string;
  visibleToRetail: boolean;
  visibleToHalf: boolean;
  visibleToWholesale: boolean;
  discountOn: boolean;
  discountType: "amount" | "percent";
  discountValue: string;
  halfDiscountOn: boolean;
  halfDiscountType: "amount" | "percent";
  halfDiscountValue: string;
  wholesaleDiscountOn: boolean;
  wholesaleDiscountType: "amount" | "percent";
  wholesaleDiscountValue: string;
  availability: Availability;
  featured: boolean;
  isNew: boolean;
  barcode: string;
}

const emptyForm = (): FormState => ({
  images: [],
  videoUrl: "",
  name: "",
  description: "",
  category: "",
  price: "",
  halfWholesalePrice: "",
  wholesalePrice: "",
  visibleToRetail: true,
  visibleToHalf: true,
  visibleToWholesale: true,
  discountOn: false,
  discountType: "percent",
  discountValue: "",
  halfDiscountOn: false,
  halfDiscountType: "percent",
  halfDiscountValue: "",
  wholesaleDiscountOn: false,
  wholesaleDiscountType: "percent",
  wholesaleDiscountValue: "",
  availability: "available",
  featured: false,
  isNew: true,
  barcode: "",
});

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

const num = (value: string) => (Number.isFinite(Number(value)) ? Number(value) : 0);

/* ---------------- small pieces ---------------- */

const availabilitySegments = [
  {
    value: "available",
    Icon: Check,
    thumb: "bg-success-soft ring-success/30",
    text: "text-success",
  },
  {
    value: "limited",
    Icon: CircleMinus,
    thumb: "bg-warning-soft ring-warning/30",
    text: "text-warning",
  },
  {
    value: "soldout",
    Icon: Ban,
    thumb: "bg-surface ring-border",
    text: "text-foreground",
  },
] as const satisfies ReadonlyArray<{
  value: Availability;
  Icon: typeof Check;
  thumb: string;
  text: string;
}>;

/** Shared sizing for panel inputs: compact on phones, tighter on desktop. */
export const panelFieldClass = "h-10 min-w-0 text-sm md:h-9 md:text-xs";

/** Compact three-way switch: one track, one sliding thumb, no extra height. */
export function PriceField({
  id,
  label,
  value,
  onChange,
  required = false,
  error,
  unit,
  numeric = false,
  placeholder = "0.00",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  error?: string | undefined;
  unit?: string | undefined;
  numeric?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="grid gap-1">
      <div className="flex min-w-0 items-center gap-2">
        <label
          htmlFor={id}
          className="flex min-w-0 shrink-0 items-center gap-1 text-[11px] font-bold text-muted-foreground"
        >
          <span className="min-w-0">{label}</span>
          {required && <span className="text-danger">*</span>}
          {unit && (
            <span className="ltr-iso rounded bg-surface-muted px-1 text-[10px] font-black text-foreground">
              {unit}
            </span>
          )}
        </label>
        <Input
          id={id}
          value={value}
          inputMode={numeric ? "numeric" : "decimal"}
          onChange={(event) =>
            onChange(
              numeric
                ? event.target.value.replace(/[^\d]/g, "")
                : event.target.value.replace(/[^\d.]/g, ""),
            )
          }
          className={cn("ltr-iso font-black", panelFieldClass, "flex-1", error && "border-danger")}
          placeholder={placeholder}
        />
      </div>
      {error && (
        <p role="alert" className="text-[10px] font-bold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** One discount for one price tier: amount or percent, with the final price. */
export function DiscountBlock({
  label,
  on,
  type,
  value,
  error,
  finalText,
  onToggle,
  onType,
  onValue,
}: {
  label: string;
  on: boolean;
  type: "amount" | "percent";
  value: string;
  error?: string | undefined;
  finalText: string;
  onToggle: (on: boolean) => void;
  onType: (type: "amount" | "percent") => void;
  onValue: (value: string) => void;
}) {
  const { t } = useApp();
  return (
    <div
      className={cn(
        "rounded-xl border px-2 py-1.5 transition",
        on ? "border-primary/40 bg-accent/40" : "bg-surface",
      )}
    >
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 text-[11px] font-bold">{label}</span>
        <Switch checked={on} onCheckedChange={onToggle} aria-label={label} className="scale-90" />
      </div>
      {on && (
        <div className="mt-1.5 grid gap-1.5">
          <div className="flex items-center gap-1.5">
            <div className="flex shrink-0 rounded-lg border bg-surface-muted/60 p-0.5" role="group">
              {(["amount", "percent"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => onType(option)}
                  aria-pressed={type === option}
                  className={cn(
                    "h-10 rounded-md px-3 text-[11px] font-bold transition md:h-9 md:px-2.5",
                    type === option
                      ? "bg-primary text-primary-foreground shadow-card"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {option === "amount" ? t("editor.amount") : t("editor.percentage")}
                </button>
              ))}
            </div>
            <div className="relative min-w-0 flex-1" dir="ltr">
              <Input
                value={value}
                inputMode="decimal"
                aria-label={t("editor.discountValue")}
                placeholder={t("editor.discountValue")}
                onChange={(event) => onValue(event.target.value.replace(/[^\d.]/g, ""))}
                className={cn(
                  "ltr-iso w-full",
                  panelFieldClass,
                  type === "percent" && "pe-8 md:pe-7",
                  error && "border-danger",
                )}
              />
              {type === "percent" && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-1 end-1 grid min-w-6 place-items-center rounded-md bg-primary/10 px-1 text-[11px] font-black text-primary md:inset-y-0.5 md:text-[10px]"
                >
                  %
                </span>
              )}
            </div>
          </div>
          {error ? (
            <p role="alert" className="text-[10px] font-bold text-danger">
              {error}
            </p>
          ) : (
            <p className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-muted-foreground">{t("editor.resultFinal")}</span>
              <span className="ltr-iso font-black text-primary">{finalText}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- panel ---------------- */
