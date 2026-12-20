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
import { useApp } from "@/shared/lib/app-state";
import { mediaUrl } from "@/shared/lib/api";
import { convert, formatAmount } from "@/shared/lib/format";
import { type Availability, type Discount, type Product, type ProductStatus } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { ConfirmDialog, DiscountPreview, Field } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Switch } from "@/shared/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Progress } from "@/shared/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { autoSlug, num, type FormState } from "@/modules/admin/product-editor-utils";

export function EditorWholesaleFields(props: Record<string, any>) {
  const { app, errors, form, patch, setErrors, t } = props;
  return (
    <>
<section className="rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.wholesale")}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t("editor.wholesaleHint")}</p>
            <div className="mt-3 grid gap-3">
              <Field
                label={`${t("editor.halfWholesalePrice")} (${app.settings.baseCurrency})`}
                htmlFor="product-half-wholesale"
                inline
              >
                <Input
                  id="product-half-wholesale"
                  value={form.halfWholesalePrice}
                  onChange={(event) => {
                    const halfWholesalePrice = event.target.value.replace(/[^\d.]/g, "");
                    patch({
                      halfWholesalePrice,
                      ...(Number(halfWholesalePrice) > 0 ? {} : { visibleToHalf: false }),
                    });
                  }}
                  inputMode="decimal"
                  className="ltr-iso h-11"
                  placeholder="0.00"
                />
              </Field>
              <Field
                label={`${t("editor.wholesalePrice")} (${app.settings.baseCurrency})`}
                htmlFor="product-wholesale"
                inline
              >
                <Input
                  id="product-wholesale"
                  value={form.wholesalePrice}
                  onChange={(event) => {
                    const wholesalePrice = event.target.value.replace(/[^\d.]/g, "");
                    patch({
                      wholesalePrice,
                      ...(Number(wholesalePrice) > 0 ? {} : { visibleToWholesale: false }),
                    });
                  }}
                  inputMode="decimal"
                  className="ltr-iso h-11"
                  placeholder="0.00"
                />
              </Field>
            </div>
            <div className="mt-3 grid gap-2">
              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("editor.showToHalf")}
                <Switch
                  checked={form.visibleToHalf && Number(form.halfWholesalePrice) > 0}
                  disabled={!(Number(form.halfWholesalePrice) > 0)}
                  onCheckedChange={(checked) => patch({ visibleToHalf: checked })}
                />
              </label>
              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("editor.showToWholesale")}
                <Switch
                  checked={form.visibleToWholesale && Number(form.wholesalePrice) > 0}
                  disabled={!(Number(form.wholesalePrice) > 0)}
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
