// @ts-nocheck
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bold,
  Check,
  ChevronDown,
  CornerDownLeft,
  ImagePlus,
  Link2,
  List,
  MoreHorizontal,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { mediaUrl } from "@/lib/api";
import { convert, formatAmount } from "@/lib/format";
import { type Availability, type Discount, type Product, type ProductStatus } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { AdminShell } from "./AdminShell";
import { ConfirmDialog, DiscountPreview, Field } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { autoSlug, num, type FormState } from "@/components/admin/product-editor-utils";

export function ProductEditor_adminPart4(props: Record<string, any>) {
  const { app, errors, form, patch, setErrors, t } = props;
  return (
    <>
<section className="rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.wholesale")}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t("editor.wholesaleHint")}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field
                label={`${t("editor.halfWholesalePrice")} (${app.settings.baseCurrency})`}
                htmlFor="product-half-wholesale"
              >
                <Input
                  id="product-half-wholesale"
                  value={form.halfWholesalePrice}
                  onChange={(event) =>
                    patch({ halfWholesalePrice: event.target.value.replace(/[^\d.]/g, "") })
                  }
                  inputMode="decimal"
                  className="ltr-iso h-11"
                  placeholder="0.00"
                />
              </Field>
              <Field
                label={`${t("editor.wholesalePrice")} (${app.settings.baseCurrency})`}
                htmlFor="product-wholesale"
              >
                <Input
                  id="product-wholesale"
                  value={form.wholesalePrice}
                  onChange={(event) =>
                    patch({ wholesalePrice: event.target.value.replace(/[^\d.]/g, "") })
                  }
                  inputMode="decimal"
                  className="ltr-iso h-11"
                  placeholder="0.00"
                />
              </Field>
              <Field
                label={t("editor.halfMinQty")}
                htmlFor="product-half-min-qty"
                hint={t("editor.halfMinQtyHint")}
              >
                <Input
                  id="product-half-min-qty"
                  value={form.halfMinQty}
                  onChange={(event) =>
                    patch({ halfMinQty: event.target.value.replace(/[^\d]/g, "") })
                  }
                  inputMode="numeric"
                  className="ltr-iso h-11"
                  placeholder="4"
                />
              </Field>
              <Field
                label={t("editor.wholesaleMinQty")}
                htmlFor="product-wholesale-min-qty"
                error={errors.wholesaleMinQty}
                hint={t("editor.wholesaleMinQtyHint")}
              >
                <Input
                  id="product-wholesale-min-qty"
                  value={form.wholesaleMinQty}
                  onChange={(event) => {
                    patch({ wholesaleMinQty: event.target.value.replace(/[^\d]/g, "") });
                    if (errors.wholesaleMinQty)
                      setErrors((prev) => ({ ...prev, wholesaleMinQty: undefined }));
                  }}
                  inputMode="numeric"
                  className="ltr-iso h-11"
                  placeholder="9"
                />
              </Field>
            </div>
            {(num(form.halfMinQty) > 0 ||
              num(form.wholesaleMinQty) > 0 ||
              num(form.halfWholesalePrice) > 0 ||
              num(form.wholesalePrice) > 0) && (
              <div className="mt-3 grid gap-1 rounded-xl bg-surface-muted px-3 py-2 text-[11px] font-bold text-muted-foreground">
                {(num(form.halfMinQty) || 1) > 1 && (
                  <span>{t("editor.rangeRetail", { to: (num(form.halfMinQty) || 1) - 1 })}</span>
                )}
                <span>
                  {t("editor.rangeHalf", {
                    from: num(form.halfMinQty) || 1,
                    to: (num(form.wholesaleMinQty) || 10) - 1,
                  })}
                </span>
                <span>{t("editor.rangeWholesale", { from: num(form.wholesaleMinQty) || 10 })}</span>
                <span className="font-normal">{t("editor.rangeHint")}</span>
              </div>
            )}
            <div className="mt-3 grid gap-2">
              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("editor.showToHalf")}
                <Switch
                  checked={form.visibleToHalf}
                  onCheckedChange={(checked) => patch({ visibleToHalf: checked })}
                />
              </label>
              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("editor.showToWholesale")}
                <Switch
                  checked={form.visibleToWholesale}
                  onCheckedChange={(checked) => patch({ visibleToWholesale: checked })}
                />
              </label>
              <p className="px-1 text-[11px] text-muted-foreground">{t("editor.showTiersHint")}</p>
            </div>
          </section>

          <section className="rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.availability")}</h2>
            <p className="text-xs text-muted-foreground">{t("editor.availabilityHint")}</p>
            <RadioGroup
              value={form.availability}
              onValueChange={(value) => patch({ availability: value as Availability })}
              dir="rtl"
              className="mt-3 grid gap-2"
            >
              {(
                [
                  { value: "available", Icon: Check, body: t("editor.availAvailableBody") },
                  { value: "limited", Icon: CornerDownLeft, body: t("editor.availLimitedBody") },
                  { value: "soldout", Icon: X, body: t("editor.availSoldoutBody") },
                ] as const
              ).map(({ value, Icon, body }) => (
                <label
                  key={value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition",
                    form.availability === value
                      ? "border-primary bg-accent/30"
                      : "bg-surface hover:bg-muted",
                  )}
                >
                  <RadioGroupItem
                    value={value}
                    className="mt-1"
                    aria-label={t(`status.${value}`)}
                  />
                  <span className="grid min-w-0 gap-0.5">
                    <span className="flex items-center gap-1.5 text-sm font-bold">
                      <Icon className="size-4" aria-hidden />
                      {t(`status.${value}`)}
                    </span>
                    <span className="text-xs text-muted-foreground">{body}</span>
                  </span>
                  <span className="ms-auto self-center">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold",
                        value === "available"
                          ? "bg-success-soft text-success"
                          : value === "limited"
                            ? "bg-warning-soft text-warning"
                            : "bg-muted text-muted-foreground",
                      )}
                    >
                      {t(`status.${value}`)}
                    </span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          </section>

          <section className="rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.visibility")}</h2>
            <div className="mt-2 grid gap-2">
              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("editor.featured")}
                <Switch
                  checked={form.featured}
                  onCheckedChange={(checked) => patch({ featured: checked })}
                />
              </label>
              <p className="px-1 text-[11px] text-muted-foreground">{t("editor.featuredHint")}</p>
              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("editor.newArrival")}
                <Switch
                  checked={form.isNew}
                  onCheckedChange={(checked) => patch({ isNew: checked })}
                />
              </label>
              <p className="px-1 text-[11px] text-muted-foreground">{t("editor.newArrivalHint")}</p>
            </div>
          </section>
    </>
  );
}
