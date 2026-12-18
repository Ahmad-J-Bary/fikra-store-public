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

export function ProductEditor_adminPart3(props: Record<string, any>) {
  const { app, errors, form, patch, setErrors, t } = props;
  return (
    <>
<section id="field-price" className="scroll-mt-24 rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.pricing")}</h2>
            <div className="mt-3 grid gap-3">
              <Field
                label={`${t("editor.basePrice")} (${app.settings.baseCurrency})`}
                htmlFor="product-price"
                required
                error={errors.price}
                hint={t("editor.basePriceHint")}
                inline
              >
                <Input
                  id="product-price"
                  value={form.price}
                  onChange={(event) => {
                    patch({ price: event.target.value.replace(/[^\d.]/g, "") });
                    setErrors((prev) => ({ ...prev, price: undefined }));
                  }}
                  onBlur={() => {
                    if (num(form.price) <= 0)
                      setErrors((prev) => ({ ...prev, price: t("checkout.requiredField") }));
                  }}
                  inputMode="decimal"
                  className="ltr-iso h-11"
                  placeholder="0.00"
                />
                <p className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                  {app.settings.enabledCurrencies.map((currency) => (
                    <span key={currency} className="rounded-full bg-surface-muted px-2 py-0.5">
                      {t("editor.equivalent")}:{" "}
                      <span className="ltr-iso">
                        {formatAmount(convert(num(form.price), currency), currency)} {currency}
                      </span>
                    </span>
                  ))}
                </p>
                <p className="mt-1 text-[10px] text-muted-foreground">{t("editor.rateHint")}</p>
              </Field>

              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("editor.discountToggle")}
                <Switch
                  checked={form.discountOn}
                  onCheckedChange={(checked) => patch({ discountOn: checked })}
                />
              </label>

              {form.discountOn && (
                <div className="grid gap-2 rounded-2xl bg-surface-muted p-3">
                  <div className="flex gap-1 rounded-xl border bg-surface p-0.5" role="group">
                    {(["amount", "percent"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => patch({ discountType: type })}
                        aria-pressed={form.discountType === type}
                        className={cn(
                          "min-h-9 flex-1 rounded-lg text-xs font-bold",
                          form.discountType === type
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {type === "amount" ? t("editor.amount") : t("editor.percentage")}
                      </button>
                    ))}
                  </div>
                  <Field
                    label={t("editor.discountValue")}
                    htmlFor="product-discount"
                    error={errors.discountValue}
                  >
                    <Input
                      id="product-discount"
                      value={form.discountValue}
                      onChange={(event) => {
                        patch({ discountValue: event.target.value.replace(/[^\d.]/g, "") });
                        setErrors((prev) => ({ ...prev, discountValue: undefined }));
                      }}
                      onBlur={() => {
                        if (form.discountOn && num(form.discountValue) >= num(form.price)) {
                          setErrors((prev) => ({
                            ...prev,
                            discountValue: t("editor.discountError"),
                          }));
                        }
                      }}
                      inputMode="decimal"
                      className="ltr-iso h-11"
                    />
                  </Field>
                  <DiscountPreview
                    priceUsd={num(form.price)}
                    discount={
                      form.discountOn
                        ? { type: form.discountType, value: num(form.discountValue) }
                        : null
                    }
                  />
                  <p className="text-[11px] text-muted-foreground">{t("editor.discountHint")}</p>
                </div>
              )}
            </div>
          </section>
    </>
  );
}
