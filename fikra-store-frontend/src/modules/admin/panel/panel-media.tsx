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
import { ProductColorsField } from "@/modules/admin/ProductColorsField";
import { RemoveProductImageButton } from "@/modules/admin/RemoveProductImageButton";

export function PanelMedia(props: Record<string, any>) {
  const { errors, form, imagesInput, money, patch, prices, sectionProps, setErrors, symbol, t, uploadFiles, uploading, videoInput } = props;
  return (
    <>
<PanelSection
              icon={<ImagePlus className="size-3.5" aria-hidden />}
              title={t("editor.media")}
              badge={form.images.length > 0 ? String(form.images.length) : undefined}
              {...sectionProps("media")}
            >
              <input
                ref={imagesInput}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                className="sr-only"
                onChange={(event) => {
                  void uploadFiles(event.target.files);
                  event.target.value = "";
                }}
              />
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => imagesInput.current?.click()}
                  disabled={uploading}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border bg-surface px-2 text-[11px] font-bold text-muted-foreground transition hover:border-primary/50 hover:bg-accent/40 hover:text-foreground disabled:opacity-60 md:h-9"
                >
                  <Upload className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">
                    {uploading ? t("editor.uploading") : t("dock.chooseImage")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => videoInput.current?.click()}
                  disabled={uploading}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border bg-surface px-2 text-[11px] font-bold text-muted-foreground transition hover:border-primary/50 hover:bg-accent/40 hover:text-foreground disabled:opacity-60 md:h-9"
                >
                  <Video className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{t("dock.chooseVideo")}</span>
                </button>
              </div>

              <p className="text-[10px] leading-snug text-muted-foreground">
                {form.images.length === 0 ? t("dock.noImages") : t("dock.mediaBody")}
              </p>

              {(form.images.length > 0 || form.videoUrl) && (
                <ul className="grid grid-cols-3 gap-1.5 min-[420px]:grid-cols-4">
                  {form.videoUrl && (
                    <li className="group relative overflow-hidden rounded-xl border bg-ink">
                      <video
                        src={mediaUrl(form.videoUrl)}
                        muted
                        playsInline
                        preload="metadata"
                        aria-label={t("dock.videoTag")}
                        className="aspect-square w-full bg-ink object-cover"
                      />
                      <span className="pointer-events-none absolute inset-0 grid place-items-center bg-ink/40">
                        <span className="grid size-7 place-items-center rounded-full bg-white/90 text-ink">
                          <Play className="size-3.5 translate-x-px" aria-hidden />
                        </span>
                      </span>
                      <span className="absolute inset-s-1 top-1 inline-flex items-center gap-0.5 rounded bg-primary px-1 py-0.5 text-[8px] font-black text-primary-foreground">
                        <Video className="size-2.5" aria-hidden />
                        {t("dock.videoTag")}
                      </span>
                      <button
                        type="button"
                        aria-label={t("dock.removeVideo")}
                        onClick={() => patch({ videoUrl: "" })}
                        className="absolute inset-e-1 top-1 grid size-8 place-items-center rounded-lg bg-danger text-on-danger opacity-100 transition focus-visible:opacity-100 md:size-6 md:opacity-0 md:group-hover:opacity-100"
                      >
                        <X className="size-3" aria-hidden />
                      </button>
                    </li>
                  )}
                  {form.images.map((url, index) => (
                    <li
                      key={`${url}-${index}`}
                      className="group relative overflow-hidden rounded-xl border"
                    >
                      <img
                        src={mediaUrl(url)}
                        alt=""
                        loading="lazy"
                        className="aspect-square w-full object-cover"
                      />
                      {index === 0 && (
                        <span className="absolute inset-s-1 top-1 rounded bg-ink px-1 py-0.5 text-[8px] font-black text-ink-foreground">
                          {t("editor.mainImage")}
                        </span>
                      )}
                      <RemoveProductImageButton
                        url={url}
                        colors={form.colors}
                        onRemoveImage={() =>
                          patch({ images: form.images.filter((_, i) => i !== index) })
                        }
                        onRemoveColor={(ids: string[]) =>
                          patch({ colors: form.colors.filter((color: { id: string }) => !ids.includes(color.id)) })
                        }
                        className="absolute inset-e-1 top-1 grid size-8 place-items-center rounded-lg bg-danger text-on-danger opacity-100 transition focus-visible:opacity-100 md:size-6 md:opacity-0 md:group-hover:opacity-100"
                      />
                      {index > 0 && (
                        <button
                          type="button"
                          aria-label={t("editor.makeMain")}
                          onClick={() => {
                            const next = [...form.images];
                            const [item] = next.splice(index, 1);
                            if (item !== undefined) next.unshift(item);
                            patch({ images: next });
                          }}
                          className="absolute inset-x-1 bottom-1 rounded bg-black/60 py-1 text-[10px] font-bold text-white opacity-100 transition focus-visible:opacity-100 md:py-0.5 md:text-[9px] md:opacity-0 md:group-hover:opacity-100"
                        >
                          {t("editor.makeMain")}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <input
                ref={videoInput}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="sr-only"
                onChange={(event) => {
                  void uploadFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </PanelSection>

            <PanelSection
              icon={<Tags className="size-3.5" aria-hidden />}
              title={t("editor.colors")}
              badge={form.colors.length > 0 ? String(form.colors.length) : undefined}
              {...sectionProps("colors")}
            >
              <p className="text-[11px] leading-snug text-muted-foreground">
                {t("editor.colorsHint")}
              </p>
              <ProductColorsField
                colors={form.colors}
                images={form.images}
                onChange={(colors) => patch({ colors })}
                onImageAdded={(url) =>
                  patch({
                    images: form.images.includes(url) ? form.images : [...form.images, url],
                  })
                }
              />
            </PanelSection>

            {/* price */}
            <PanelSection
              icon={<Wallet className="size-3.5" aria-hidden />}
              title={t("editor.tierRetail")}
              badge={prices.price > 0 ? money(prices.final) : undefined}
              {...sectionProps("retail")}
            >
              <PriceField
                id="panel-price"
                label={t("editor.basePrice")}
                unit={symbol}
                required
                error={errors.price}
                value={form.price}
                onChange={(value) => {
                  patch({ price: value });
                  if (errors.price) setErrors((prev) => ({ ...prev, price: undefined }));
                }}
              />
              <DiscountBlock
                label={t("editor.discountToggle")}
                on={form.discountOn}
                type={form.discountType}
                value={form.discountValue}
                error={errors.discountValue}
                finalText={money(prices.final)}
                onToggle={(on) => patch({ discountOn: on })}
                onType={(type) => {
                  patch({ discountType: type });
                  if (errors.discountValue)
                    setErrors((prev) => ({ ...prev, discountValue: undefined }));
                }}
                onValue={(value) => {
                  patch({ discountValue: value });
                  if (errors.discountValue)
                    setErrors((prev) => ({ ...prev, discountValue: undefined }));
                }}
              />
              <SwitchRow
                label={t("editor.showToRetail")}
                checked={form.visibleToRetail}
                onChange={(checked) => patch({ visibleToRetail: checked })}
              />
            </PanelSection>
    </>
  );
}
