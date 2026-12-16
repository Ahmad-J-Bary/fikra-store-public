// @ts-nocheck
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
import { AvailabilitySegmented, BlockTitle, ToggleRow } from "@/components/admin/product-panel-fields-a";
import { PriceField, DiscountBlock } from "@/components/admin/product-panel-fields-b";

export function ProductPanel_adminPart1(props: Record<string, any>) {
  const { addCategory, app, categoryOpen, errors, form, newCategory, patch, sectionProps, setCategoryOpen, setErrors, setNewCategory, t } = props;
  return (
    <>
<PanelSection
              icon={<Info className="size-3.5" aria-hidden />}
              title={t("dock.basics")}
              {...sectionProps("basics")}
            >
              <div className="grid grid-cols-1 items-start gap-2 min-[420px]:grid-cols-[minmax(0,1fr)_7rem]">
                <Field label={t("editor.name")} htmlFor="panel-name" required error={errors.name}>
                  <Input
                    id="panel-name"
                    value={form.name}
                    maxLength={80}
                    onChange={(event) => {
                      patch({ name: event.target.value });
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    placeholder={t("editor.namePlaceholder")}
                    className="h-11 text-base md:h-9 md:text-xs"
                  />
                </Field>
                <Field
                  label={t("editor.barcode")}
                  htmlFor="panel-barcode"
                  error={errors.barcode}
                  hint={t("editor.barcodeOptional")}
                >
                  <Input
                    id="panel-barcode"
                    value={form.barcode}
                    inputMode="numeric"
                    onChange={(event) => {
                      patch({ barcode: event.target.value });
                      if (errors.barcode) setErrors((prev) => ({ ...prev, barcode: undefined }));
                    }}
                    className="ltr-iso h-11 text-base md:h-9 md:text-xs"
                    placeholder="6130000000000"
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 items-start gap-2 min-[420px]:grid-cols-2">
                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-bold">
                      {t("editor.category")} <span className="text-danger">*</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCategoryOpen((open) => !open)}
                      aria-expanded={categoryOpen}
                      className="text-[11px] font-bold text-primary hover:underline"
                    >
                      + {t("editor.createCategory")}
                    </button>
                  </div>
                  <Select
                    value={form.category || undefined}
                    onValueChange={(value) => {
                      patch({ category: value });
                      setErrors((prev) => ({ ...prev, category: undefined }));
                    }}
                  >
                    <SelectTrigger
                      className={cn(
                        "h-11 text-base md:text-sm",
                        errors.category && "border-danger",
                      )}
                      aria-label={t("editor.category")}
                    >
                      <SelectValue placeholder={t("dock.noCategory")} />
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
                    <p role="alert" className="text-[11px] font-bold text-danger">
                      {errors.category}
                    </p>
                  )}
                  {categoryOpen && (
                    <div className="flex items-center gap-1 rounded-lg border border-dashed bg-surface-muted/60 p-1">
                      <Input
                        autoFocus
                        value={newCategory}
                        onChange={(event) => setNewCategory(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            addCategory();
                          }
                        }}
                        placeholder={t("categories.namePlaceholder")}
                        className="h-11 flex-1 border-0 bg-transparent px-1.5 text-base shadow-none focus-visible:ring-0 md:h-7 md:text-xs"
                      />
                      <Button
                        size="sm"
                        disabled={!newCategory.trim()}
                        onClick={addCategory}
                        className="h-11 rounded-md px-3 text-[11px] font-bold md:h-7 md:px-2"
                      >
                        {t("common.add")}
                      </Button>
                    </div>
                  )}
                </div>

                <div className="grid gap-1.5">
                  <label htmlFor="panel-description" className="text-sm font-bold">
                    {t("editor.description")}
                  </label>
                  <Textarea
                    id="panel-description"
                    value={form.description}
                    maxLength={500}
                    rows={3}
                    onChange={(event) => patch({ description: event.target.value })}
                    placeholder={t("editor.descriptionPlaceholder")}
                    className="min-h-19 text-base md:text-xs"
                  />
                </div>
              </div>
            </PanelSection>
    </>
  );
}
