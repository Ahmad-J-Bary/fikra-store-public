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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { AvailabilitySegmented, BlockTitle, ToggleRow } from "@/modules/admin/product-panel-fields-a";
import { PriceField, DiscountBlock } from "@/modules/admin/product-panel-fields-b";

export function PanelTiers(props: Record<string, any>) {
  const { errors, form, money, patch, prices, sectionProps, setErrors, symbol, t } = props;
  return (
    <>
<PanelSection
              icon={<Tags className="size-3.5" aria-hidden />}
              title={t("editor.tierHalf")}
              badge={prices.half > 0 ? money(prices.halfFinal) : undefined}
              {...sectionProps("half")}
            >
              <PriceField
                id="panel-half-price"
                label={t("editor.halfWholesalePrice")}
                unit={symbol}
                value={form.halfWholesalePrice}
                onChange={(value) =>
                  patch({
                    halfWholesalePrice: value,
                    ...(Number(value) > 0 ? {} : { visibleToHalf: false }),
                  })
                }
              />
              <DiscountBlock
                label={t("editor.discountToggle")}
                on={form.halfDiscountOn}
                type={form.halfDiscountType}
                value={form.halfDiscountValue}
                error={errors.halfDiscountValue}
                finalText={money(prices.halfFinal)}
                onToggle={(on) => patch({ halfDiscountOn: on })}
                onType={(type) => {
                  patch({ halfDiscountType: type });
                  if (errors.halfDiscountValue)
                    setErrors((prev) => ({ ...prev, halfDiscountValue: undefined }));
                }}
                onValue={(value) => {
                  patch({ halfDiscountValue: value });
                  if (errors.halfDiscountValue)
                    setErrors((prev) => ({ ...prev, halfDiscountValue: undefined }));
                }}
              />
              <SwitchRow
                label={t("editor.showToHalf")}
                checked={form.visibleToHalf && prices.halfFinal > 0}
                disabled={!(prices.halfFinal > 0)}
                onChange={(checked) => patch({ visibleToHalf: checked })}
              />
            </PanelSection>

            <PanelSection
              icon={<Boxes className="size-3.5" aria-hidden />}
              title={t("editor.tierWholesale")}
              badge={prices.wholesale > 0 ? money(prices.wholesaleFinal) : undefined}
              {...sectionProps("wholesale")}
            >
              <PriceField
                id="panel-wholesale-price"
                label={t("editor.wholesalePrice")}
                unit={symbol}
                value={form.wholesalePrice}
                onChange={(value) =>
                  patch({
                    wholesalePrice: value,
                    ...(Number(value) > 0 ? {} : { visibleToWholesale: false }),
                  })
                }
              />
              <DiscountBlock
                label={t("editor.discountToggle")}
                on={form.wholesaleDiscountOn}
                type={form.wholesaleDiscountType}
                value={form.wholesaleDiscountValue}
                error={errors.wholesaleDiscountValue}
                finalText={money(prices.wholesaleFinal)}
                onToggle={(on) => patch({ wholesaleDiscountOn: on })}
                onType={(type) => {
                  patch({ wholesaleDiscountType: type });
                  if (errors.wholesaleDiscountValue)
                    setErrors((prev) => ({ ...prev, wholesaleDiscountValue: undefined }));
                }}
                onValue={(value) => {
                  patch({ wholesaleDiscountValue: value });
                  if (errors.wholesaleDiscountValue)
                    setErrors((prev) => ({ ...prev, wholesaleDiscountValue: undefined }));
                }}
              />
              <SwitchRow
                label={t("editor.showToWholesale")}
                checked={form.visibleToWholesale && prices.wholesaleFinal > 0}
                disabled={!(prices.wholesaleFinal > 0)}
                onChange={(checked) => patch({ visibleToWholesale: checked })}
              />
            </PanelSection>

            {/* availability + extra options */}
            <PanelSection
              icon={<Sparkles className="size-3.5" aria-hidden />}
              title={t("dock.extras")}
              {...sectionProps("extras")}
            >
              <div className="grid gap-1.5">
                <BlockTitle
                  icon={<Truck className="size-3.5" aria-hidden />}
                  title={t("dock.availability")}
                />
                <AvailabilitySegmented
                  value={form.availability}
                  onChange={(value) => patch({ availability: value })}
                  labels={{
                    available: t("status.available"),
                    limited: t("status.limited"),
                    soldout: t("status.soldout"),
                  }}
                />
              </div>

              <div className="grid gap-2 border-t pt-2.5">
                <ToggleRow
                  label={t("editor.featured")}
                  hint={t("editor.featuredHint")}
                  checked={form.featured}
                  onChange={(checked) => patch({ featured: checked })}
                />
                <ToggleRow
                  label={t("editor.newArrival")}
                  hint={t("editor.newArrivalHint")}
                  checked={form.isNew}
                  onChange={(checked) => patch({ isNew: checked })}
                />
              </div>
            </PanelSection>
    </>
  );
}
