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
import { useApp } from "@/lib/app-state";
import { mediaUrl } from "@/lib/api";
import { currencySymbol, formatMoneyLabel } from "@/lib/format";
import type { Availability, Discount, Product, ProductStatus } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { ConfirmDialog, Field } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { AdminSheet, PanelSection, SwitchRow } from "@/components/admin/panels";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
interface FormState {
  images: string[];
  videoUrl: string;
  name: string;
  description: string;
  category: string;
  price: string;
  halfWholesalePrice: string;
  wholesalePrice: string;
  halfMinQty: string;
  wholesaleMinQty: string;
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
  halfMinQty: "",
  wholesaleMinQty: "",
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

/** Compact three-way switch: one track, one sliding thumb, no extra height. */
export function AvailabilitySegmented({
  value,
  onChange,
  labels,
}: {
  value: Availability;
  onChange: (next: Availability) => void;
  labels: Record<Availability, string>;
}) {
  const index = Math.max(
    0,
    availabilitySegments.findIndex((option) => option.value === value),
  );
  const active = availabilitySegments[index];

  return (
    <div
      role="radiogroup"
      className="relative rounded-xl bg-surface-muted p-0.5 ring-1 ring-border/60"
    >
      <div className="relative grid grid-cols-3">
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 w-1/3 rounded-lg shadow-sm ring-1 transition-[inset-inline-start,background-color] duration-300 ease-out",
            active?.thumb,
          )}
          style={{ insetInlineStart: `${index * (100 / 3)}%` }}
        />
        {availabilitySegments.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              className={cn(
                "relative z-10 flex min-h-9 items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-[10px] font-bold transition-colors md:min-h-8 md:text-[11px]",
                selected
                  ? cn(option.text, "font-extrabold")
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <option.Icon className="size-3 shrink-0 md:size-3.5" aria-hidden />
              <span className="truncate">{labels[option.value]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Small title that labels one block of a tab. */
export function BlockTitle({
  icon,
  title,
  hint,
}: {
  icon?: React.ReactNode;
  title: string;
  hint?: string | undefined;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {icon && <span className="text-muted-foreground">{icon}</span>}
      <h4 className="text-[11px] font-black text-muted-foreground">{title}</h4>
      {hint && <span className="ms-auto text-[10px] text-muted-foreground">{hint}</span>}
    </div>
  );
}

export function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      className={cn(
        "flex items-center gap-2.5 rounded-lg border px-2.5 py-1.5 transition",
        checked ? "border-primary/40 bg-accent/40" : "bg-surface hover:bg-muted/60",
      )}
    >
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-xs font-bold">{label}</span>
        {hint && <span className="text-[10px] leading-tight text-muted-foreground">{hint}</span>}
      </span>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        aria-label={label}
        className="scale-90"
      />
    </label>
  );
}

/** Amount field with the currency symbol in its label. */
