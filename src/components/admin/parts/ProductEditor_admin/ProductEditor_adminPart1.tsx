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

export function ProductEditor_adminPart1(props: Record<string, any>) {
  const { app, errors, form, patch, setCategoryDialog, setErrors, settled, summaryRef, t, wrapSelection } = props;
  return (
    <>
{(Object.keys(errors).length > 0 || settled) && (
            <div
              ref={summaryRef}
              tabIndex={-1}
              role="alert"
              className={cn(
                "rounded-2xl border p-3 text-sm font-bold",
                Object.keys(errors).length > 0
                  ? "border-danger/30 bg-danger-soft text-danger"
                  : "border-success/30 bg-success-soft text-success",
              )}
            >
              {Object.keys(errors).length > 0 ? (
                <>
                  {t("editor.errorSummary")}
                  <ul className="mt-1 grid gap-0.5 text-xs font-normal">
                    {Object.entries(errors).map(([key, message]) => (
                      <li key={key}>
                        <a href={`#field-${key}`} className="underline underline-offset-2">
                          {message}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                t("editor.savedToast")
              )}
            </div>
          )}

          <section id="field-name" className="scroll-mt-24 rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.basic")}</h2>
            <div className="mt-3 grid gap-3">
              <Field
                label={t("editor.name")}
                htmlFor="product-name"
                required
                error={errors.name}
                hint={`${form.name.length}/80`}
              >
                <Input
                  id="product-name"
                  value={form.name}
                  maxLength={80}
                  onChange={(event) => {
                    patch({ name: event.target.value });
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  onBlur={() => {
                    if (!form.name.trim())
                      setErrors((prev) => ({ ...prev, name: t("checkout.requiredField") }));
                  }}
                  placeholder={t("editor.namePlaceholder")}
                  className="h-11"
                />
              </Field>

              <div className="grid gap-1.5">
                <span className="text-sm font-bold">{t("editor.description")}</span>
                <div className="flex flex-wrap gap-1">
                  {[
                    { key: "bold", Icon: Bold, label: t("editor.bold"), before: "**", after: "**" },
                    {
                      key: "list",
                      Icon: List,
                      label: t("editor.bulletList"),
                      before: "- ",
                      after: "",
                    },
                    {
                      key: "link",
                      Icon: Link2,
                      label: t("editor.link"),
                      before: "[",
                      after: "](https://)",
                    },
                  ].map(({ key, Icon, label, before, after }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => wrapSelection(before, after)}
                      aria-label={label}
                      title={label}
                      className="grid size-9 place-items-center rounded-lg border bg-surface hover:bg-muted"
                    >
                      <Icon className="size-4" aria-hidden />
                    </button>
                  ))}
                  <span className="ltr-iso ms-auto self-center text-[11px] text-muted-foreground">
                    {form.description.length}/500
                  </span>
                </div>
                <Textarea
                  id="editor-description"
                  value={form.description}
                  maxLength={500}
                  onChange={(event) => patch({ description: event.target.value })}
                  rows={4}
                  placeholder={t("editor.descriptionPlaceholder")}
                />
              </div>

              <div id="field-category" className="grid gap-1.5 scroll-mt-24">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">
                    {t("editor.category")} <span className="text-danger">*</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setCategoryDialog(true)}
                    className="inline-flex min-h-8 items-center gap-1 text-xs font-bold text-primary"
                  >
                    <Plus className="size-3.5" aria-hidden />
                    {t("editor.createCategory")}
                  </button>
                </div>
                <Select
                  value={form.category || undefined}
                  onValueChange={(value) => {
                    patch({ category: value });
                    setErrors((prev) => ({ ...prev, category: undefined }));
                  }}
                >
                  <SelectTrigger className="h-11" aria-label={t("editor.category")}>
                    <SelectValue placeholder={t("common.all")} />
                  </SelectTrigger>
                  <SelectContent>
                    {app.categories.map((category) => (
                      <SelectItem key={category.slug} value={category.slug}>
                        {category.name[app.lang]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.category && (
                  <p role="alert" className="text-xs font-bold text-danger">
                    {errors.category}
                  </p>
                )}
              </div>

              <div id="field-barcode" className="scroll-mt-24">
                <Field
                  label={t("editor.barcode")}
                  htmlFor="product-barcode"
                  error={errors.barcode}
                  hint={t("editor.barcodeOptional")}
                >
                  <Input
                    id="product-barcode"
                    value={form.barcode}
                    inputMode="numeric"
                    onChange={(event) => {
                      patch({ barcode: event.target.value });
                      if (errors.barcode) setErrors((prev) => ({ ...prev, barcode: undefined }));
                    }}
                    className="ltr-iso h-11"
                    placeholder="6130000000000"
                  />
                </Field>
              </div>
            </div>
          </section>
    </>
  );
}
