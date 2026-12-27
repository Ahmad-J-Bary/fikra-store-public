// @ts-nocheck
import { useAppNavigate } from "@/shared/navigation";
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
import { autoSlug, discountTooLarge, num, type FormState } from "@/modules/admin/product-editor-utils";

export function EditorPriceFields(props: Record<string, any>) {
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
                        onClick={() => {
                          patch({ discountType: type });
                          setErrors((prev) => ({ ...prev, discountValue: undefined }));
                        }}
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
                    <div className="relative" dir="ltr">
                      <Input
                        id="product-discount"
                        value={form.discountValue}
                        onChange={(event) => {
                          patch({ discountValue: event.target.value.replace(/[^\d.]/g, "") });
                          setErrors((prev) => ({ ...prev, discountValue: undefined }));
                        }}
                        onBlur={() => {
                          if (
                            form.discountOn &&
                            discountTooLarge(form.discountType, form.discountValue, form.price)
                          ) {
                            setErrors((prev) => ({
                              ...prev,
                              discountValue: t("editor.discountError"),
                            }));
                          }
                        }}
                        inputMode="decimal"
                        className={cn("ltr-iso h-11", form.discountType === "percent" && "pe-11")}
                      />
                      {form.discountType === "percent" && (
                        <span
                          aria-hidden
                          className="pointer-events-none absolute inset-y-1.5 end-1.5 grid min-w-8 place-items-center rounded-lg bg-primary/10 px-1.5 text-sm font-black text-primary"
                        >
                          %
                        </span>
                      )}
                    </div>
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
