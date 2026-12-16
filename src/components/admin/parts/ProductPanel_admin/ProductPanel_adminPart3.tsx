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

export function ProductPanel_adminPart3(props: Record<string, any>) {
  const { errors, form, money, patch, prices, sectionProps, setErrors, symbol, t } = props;
  return (
    <>
<PanelSection
              icon={<Tags className="size-3.5" aria-hidden />}
              title={t("editor.tierHalf")}
              badge={prices.half > 0 ? money(prices.halfFinal) : undefined}
              {...sectionProps("half")}
            >
              <div className="grid grid-cols-1 items-start gap-2 min-[420px]:grid-cols-[minmax(0,1fr)_6.5rem]">
                <PriceField
                  id="panel-half-price"
                  label={t("editor.halfWholesalePrice")}
                  unit={symbol}
                  value={form.halfWholesalePrice}
                  onChange={(value) => patch({ halfWholesalePrice: value })}
                />
                <PriceField
                  id="panel-half-min-qty"
                  label={t("editor.halfMinQty")}
                  numeric
                  placeholder="4"
                  value={form.halfMinQty}
                  onChange={(value) => patch({ halfMinQty: value })}
                />
              </div>
              <DiscountBlock
                label={t("editor.discountToggle")}
                on={form.halfDiscountOn}
                type={form.halfDiscountType}
                value={form.halfDiscountValue}
                error={errors.halfDiscountValue}
                finalText={money(prices.halfFinal)}
                onToggle={(on) => patch({ halfDiscountOn: on })}
                onType={(type) => patch({ halfDiscountType: type })}
                onValue={(value) => {
                  patch({ halfDiscountValue: value });
                  if (errors.halfDiscountValue)
                    setErrors((prev) => ({ ...prev, halfDiscountValue: undefined }));
                }}
              />
              <SwitchRow
                label={t("editor.showToHalf")}
                checked={form.visibleToHalf}
                onChange={(checked) => patch({ visibleToHalf: checked })}
              />
            </PanelSection>

            <PanelSection
              icon={<Boxes className="size-3.5" aria-hidden />}
              title={t("editor.tierWholesale")}
              badge={prices.wholesale > 0 ? money(prices.wholesaleFinal) : undefined}
              {...sectionProps("wholesale")}
            >
              <div className="grid grid-cols-1 items-start gap-2 min-[420px]:grid-cols-[minmax(0,1fr)_6.5rem]">
                <PriceField
                  id="panel-wholesale-price"
                  label={t("editor.wholesalePrice")}
                  unit={symbol}
                  value={form.wholesalePrice}
                  onChange={(value) => patch({ wholesalePrice: value })}
                />
                <PriceField
                  id="panel-wholesale-min-qty"
                  label={t("editor.wholesaleMinQty")}
                  numeric
                  placeholder="9"
                  error={errors.wholesaleMinQty}
                  value={form.wholesaleMinQty}
                  onChange={(value) => {
                    patch({ wholesaleMinQty: value });
                    if (errors.wholesaleMinQty)
                      setErrors((prev) => ({ ...prev, wholesaleMinQty: undefined }));
                  }}
                />
              </div>
              <DiscountBlock
                label={t("editor.discountToggle")}
                on={form.wholesaleDiscountOn}
                type={form.wholesaleDiscountType}
                value={form.wholesaleDiscountValue}
                error={errors.wholesaleDiscountValue}
                finalText={money(prices.wholesaleFinal)}
                onToggle={(on) => patch({ wholesaleDiscountOn: on })}
                onType={(type) => patch({ wholesaleDiscountType: type })}
                onValue={(value) => {
                  patch({ wholesaleDiscountValue: value });
                  if (errors.wholesaleDiscountValue)
                    setErrors((prev) => ({ ...prev, wholesaleDiscountValue: undefined }));
                }}
              />
              <SwitchRow
                label={t("editor.showToWholesale")}
                checked={form.visibleToWholesale}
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
