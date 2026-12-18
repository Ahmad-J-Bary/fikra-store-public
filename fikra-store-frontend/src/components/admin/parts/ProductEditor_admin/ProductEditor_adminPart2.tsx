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
import { ProductColorsField } from "@/components/admin/ProductColorsField";
import { RemoveProductImageButton } from "@/components/admin/RemoveProductImageButton";

export function ProductEditor_adminPart2(props: Record<string, any>) {
  const { app, form, imagesInput, patch, t, uploadFiles, uploading, videoInput } = props;
  return (
    <>
<section className="rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.media")}</h2>
            <div className="mt-3 grid gap-3">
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
              <button
                type="button"
                onClick={() => imagesInput.current?.click()}
                disabled={uploading !== null}
                className="grid justify-items-center gap-1.5 rounded-2xl border border-dashed bg-surface-muted/50 px-4 py-7 text-center transition hover:bg-surface-muted disabled:opacity-60"
              >
                <ImagePlus className="size-7 text-muted-foreground" aria-hidden />
                <span className="text-sm font-bold">{t("editor.dropzone")}</span>
                <span className="text-xs text-muted-foreground">{t("editor.mediaHint")}</span>
                <span className="mt-1 inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground">
                  <Upload className="size-3.5" aria-hidden />
                  {t("editor.chooseFiles")}
                </span>
              </button>

              {uploading && (
                <div aria-live="polite" className="grid gap-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{t("editor.uploading")}</span>
                    <span className="ltr-iso">
                      {uploading.done}/{uploading.total}
                    </span>
                  </div>
                  <Progress value={(uploading.done / uploading.total) * 100} className="h-2" />
                </div>
              )}

              {form.images.length > 0 && (
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {form.images.map((url, index) => (
                    <li
                      key={`${url}-${index}`}
                      className="relative overflow-hidden rounded-xl border"
                    >
                      <img
                        src={mediaUrl(url)}
                        alt={t("editor.mainImage")}
                        loading="lazy"
                        className="aspect-square w-full object-cover"
                      />
                      {index === 0 && (
                        <span className="absolute inset-x-1 top-1 rounded bg-ink px-1 py-0.5 text-center text-[9px] font-black text-ink-foreground">
                          {t("editor.mainImage")}
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/55 p-1">
                        <button
                          type="button"
                          aria-label={t("editor.moveStart")}
                          disabled={index === 0}
                          onClick={() => {
                            const next = [...form.images];
                            const [item] = next.splice(index, 1);
                            if (item !== undefined) next.unshift(item);
                            patch({ images: next });
                          }}
                          className="grid size-6 place-items-center rounded bg-white/20 text-white disabled:opacity-30"
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          aria-label={t("editor.makeMain")}
                          onClick={() => {
                            const next = [...form.images];
                            const [item] = next.splice(index, 1);
                            if (item !== undefined) next.unshift(item);
                            patch({ images: next });
                          }}
                          className="grid size-6 place-items-center rounded bg-white/20 text-white"
                        >
                          <Star className="size-3" aria-hidden />
                        </button>
                        <RemoveProductImageButton
                          url={url}
                          colors={form.colors}
                          onRemoveImage={() =>
                            patch({ images: form.images.filter((_, i) => i !== index) })
                          }
                          onRemoveColor={(ids: string[]) =>
                            patch({ colors: form.colors.filter((color: { id: string }) => !ids.includes(color.id)) })
                          }
                          className="grid size-6 place-items-center rounded bg-white/20 text-white"
                        />
                        <button
                          type="button"
                          aria-label={t("editor.moveEnd")}
                          disabled={index === form.images.length - 1}
                          onClick={() => {
                            const next = [...form.images];
                            const [item] = next.splice(index, 1);
                            if (item !== undefined) next.push(item);
                            patch({ images: next });
                          }}
                          className="grid size-6 place-items-center rounded bg-white/20 text-white disabled:opacity-30"
                        >
                          ›
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="grid gap-1">
                <Progress
                  value={
                    app.mediaQuota.totalBytes > 0
                      ? (app.mediaQuota.usedBytes / app.mediaQuota.totalBytes) * 100
                      : 0
                  }
                  className="h-1.5"
                />
                <p className="text-[11px] text-muted-foreground">
                  {t("editor.quota")}:{" "}
                  <span className="ltr-iso">
                    {(app.mediaQuota.usedBytes / (1024 * 1024 * 1024)).toFixed(2)} GB
                  </span>{" "}
                  /{" "}
                  <span className="ltr-iso">
                    {(app.mediaQuota.totalBytes / (1024 * 1024 * 1024)).toFixed(0)} GB
                  </span>
                </p>
              </div>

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
              <button
                type="button"
                onClick={() => videoInput.current?.click()}
                disabled={uploading !== null}
                className="grid justify-items-center gap-1.5 rounded-2xl border border-dashed bg-surface-muted/50 px-4 py-7 text-center transition hover:bg-surface-muted disabled:opacity-60"
              >
                <Upload className="size-7 text-muted-foreground" aria-hidden />
                <span className="text-sm font-bold">{t("editor.uploadVideo")}</span>
                <span className="text-xs text-muted-foreground">{t("editor.videoHint")}</span>
              </button>

              {form.videoUrl && (
                <div className="grid gap-1">
                  <video
                    src={mediaUrl(form.videoUrl)}
                    controls
                    className="w-full rounded-xl border bg-black"
                  />
                  <button
                    type="button"
                    onClick={() => patch({ videoUrl: "" })}
                    className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-danger/30 text-xs font-bold text-danger"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    {t("common.delete")}
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.colors")}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t("editor.colorsHint")}</p>
            <div className="mt-3">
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
            </div>
          </section>
    </>
  );
}
