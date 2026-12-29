import { Check, ImagePlus, Loader2, Palette, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { mediaUrl } from "@/shared/lib/api";
import { COLOR_PRESETS, isValidHex, normalizeHex } from "@/shared/lib/color-presets";
import { cn } from "@/shared/lib/utils";
import type { ProductColor } from "@/modules/admin/product-editor-utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

function isLightColor(hex: string): boolean {
  const clean = normalizeHex(hex).slice(1);
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

/**
 * Manage the product colors: pick a color from the preset palette or a custom
 * hex value, then link it to a product image, a media library image or a new
 * upload. Used by both the product editor page and the side panel.
 */
export function ProductColorsField({
  colors,
  images,
  onChange,
  onImageAdded,
}: {
  colors: ProductColor[];
  images: string[];
  onChange: (next: ProductColor[]) => void;
  onImageAdded?: ((url: string) => void) | undefined;
}) {
  const app = useApp();
  const { t } = app;
  const [name, setName] = useState("");
  const [hex, setHex] = useState("");
  const [image, setImage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement | null>(null);

  // Only the images of this product (plus the current color image while editing).
  const imageChoices = Array.from(new Set(image ? [...images, image] : images));
  const previewUrl = mediaUrl(image);
  const cleanHex = hex.trim() ? normalizeHex(hex) : "";

  const reset = () => {
    setName("");
    setHex("");
    setImage("");
    setEditingId(null);
  };

  const pickPreset = (presetName: string, presetHex: string) => {
    setHex(presetHex);
    setName(presetName);
  };

  const submit = () => {
    const cleanName = name.trim();
    if (!cleanName) {
      toast.error(t("editor.colorNameRequired"));
      return;
    }
    if (cleanHex && !isValidHex(cleanHex)) {
      toast.error(t("editor.colorHexInvalid"));
      return;
    }
    const nextColor: ProductColor = {
      id: editingId ?? `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      hex: cleanHex || undefined,
      image: image || undefined,
    };
    if (editingId) {
      onChange(colors.map((color) => (color.id === editingId ? nextColor : color)));
    } else {
      onChange([...colors, nextColor]);
    }
    reset();
  };

  const startEdit = (color: ProductColor) => {
    setEditingId(color.id);
    setName(color.name);
    setHex(color.hex ?? "");
    setImage(color.image ?? "");
  };

  const uploadImage = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const [item] = await app.uploadMedia([file]);
      if (item?.url) {
        setImage(item.url);
        onImageAdded?.(item.url);
      }
      toast.success(t("common.done"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="grid gap-3">
      {colors.length > 0 ? (
        <ul className="grid gap-2">
          {colors.map((color) => {
            const colorSrc = mediaUrl(color.image);
            const light = color.hex ? isLightColor(color.hex) : false;
            return (
              <li
                key={color.id}
                style={color.hex ? { backgroundColor: color.hex } : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border p-2 transition",
                  color.hex
                    ? light
                      ? "border-black/10 text-neutral-900"
                      : "border-white/20 text-white"
                    : "border-border bg-surface text-foreground",
                  editingId === color.id
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-card"
                    : color.hex
                      ? "hover:brightness-105"
                      : "hover:bg-surface-muted/60",
                )}
              >
                {colorSrc ? (
                  <img
                    src={colorSrc}
                    alt={color.name}
                    loading="lazy"
                    className="size-11 shrink-0 rounded-lg border border-white/40 object-cover shadow-sm"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="grid size-11 shrink-0 place-items-center rounded-lg border border-current/25 bg-current/10"
                  >
                    <Palette className="size-4 opacity-70" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold">{color.name}</span>
                  {color.hex && (
                    <span className="ltr-iso block text-[10px] font-medium opacity-75">
                      {color.hex}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  aria-label={t("editor.editColor")}
                  title={t("editor.editColor")}
                  onClick={() => startEdit(color)}
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-lg border transition md:size-8",
                    color.hex
                      ? light
                        ? "border-black/15 bg-white/50 text-neutral-700 hover:bg-white/80"
                        : "border-white/25 bg-white/10 text-white hover:bg-white/25"
                      : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Pencil className="size-3.5" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={t("editor.removeColor")}
                  title={t("editor.removeColor")}
                  onClick={() => {
                    if (editingId === color.id) reset();
                    onChange(colors.filter((item) => item.id !== color.id));
                  }}
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-lg border transition md:size-8",
                    color.hex
                      ? light
                        ? "border-black/15 bg-white/50 text-neutral-700 hover:border-danger hover:bg-danger hover:text-white"
                        : "border-white/25 bg-white/10 text-white hover:border-danger hover:bg-danger"
                      : "border-border text-danger hover:bg-danger-soft",
                  )}
                >
                  <X className="size-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed px-3 py-2 text-xs text-muted-foreground">
          {t("editor.noColors")}
        </p>
      )}

      <div className="grid gap-2.5 rounded-2xl border bg-surface-muted/50 p-3">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-primary">
            <Palette className="size-3.5" aria-hidden />
          </span>
          <span className="text-sm font-bold">
            {editingId ? t("editor.editColor") : t("editor.addColor")}
          </span>
          {editingId && (
            <button
              type="button"
              onClick={reset}
              className="ms-auto text-[11px] font-bold text-muted-foreground hover:text-foreground"
            >
              {t("common.cancel")}
            </button>
          )}
        </div>

        <div className="grid gap-1.5">
          <span className="text-sm font-bold">{t("editor.colorPalette")}</span>
          <div className="grid grid-cols-9 justify-items-center gap-1.5">
            {COLOR_PRESETS.map((preset) => {
              const active = cleanHex.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => pickPreset(preset.name, preset.hex)}
                  aria-label={preset.name}
                  title={preset.name}
                  aria-pressed={active}
                  className={cn(
                    "grid aspect-square w-full max-w-9 place-items-center rounded-full border-2 shadow-sm transition hover:scale-110",
                    active ? "border-primary ring-2 ring-primary/30" : "border-border",
                  )}
                  style={{ background: preset.hex }}
                >
                  {active && (
                    <Check
                      className="size-3.5"
                      style={{ color: preset.hex === "#FFFFFF" ? "#111111" : "#FFFFFF" }}
                      aria-hidden
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <label className="grid gap-1">
            <span className="text-sm font-bold">{t("editor.colorName")}</span>
            <Input
              value={name}
              maxLength={30}
              onChange={(event) => setName(event.target.value)}
              placeholder={t("editor.colorNamePlaceholder")}
              className="h-10 text-sm md:h-9 md:text-xs"
            />
          </label>
          <div className="grid gap-1">
            <span className="text-sm font-bold">{t("editor.colorHex")}</span>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={isValidHex(cleanHex) ? cleanHex : "#000000"}
                onChange={(event) => setHex(event.target.value.toUpperCase())}
                aria-label={t("editor.colorHex")}
                className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border bg-surface p-1 md:h-9"
              />
              <Input
                value={hex}
                onChange={(event) => setHex(event.target.value)}
                onBlur={() => {
                  if (hex.trim()) setHex(normalizeHex(hex));
                }}
                placeholder="#EF4444"
                maxLength={7}
                dir="ltr"
                className="ltr-iso h-10 min-w-0 flex-1 text-sm md:h-9 md:text-xs"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-1.5">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold">{t("editor.colorImage")}</span>
            <span className="text-[11px] text-muted-foreground">
              {t("editor.colorImageOptional")}
            </span>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
              className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-lg border bg-surface px-2.5 text-[11px] font-bold transition hover:border-primary/50 hover:bg-accent/40 disabled:opacity-60 md:h-8"
            >
              {uploading ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Upload className="size-3.5" aria-hidden />
              )}
              {uploading
                ? t("editor.uploading")
                : image
                  ? t("editor.replaceColorImage")
                  : t("editor.uploadColorImage")}
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={(event) => {
                void uploadImage(event.target.files);
                event.target.value = "";
              }}
            />
          </div>
          <div className="grid max-h-44 grid-cols-5 gap-1.5 overflow-y-auto rounded-xl border bg-surface p-1.5 sm:grid-cols-6">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
              aria-label={t("editor.uploadColorImage")}
              title={t("editor.uploadColorImage")}
              className={cn(
                "grid aspect-square place-items-center rounded-lg border border-dashed text-muted-foreground transition hover:bg-muted disabled:opacity-60",
                !image && "border-primary/60",
              )}
            >
              {uploading ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <ImagePlus className="size-4" aria-hidden />
              )}
            </button>
            {imageChoices.map((url) => {
              const active = image === url;
              const usedBy = colors.find((color) => color.id !== editingId && color.image === url);
              return (
                <button
                  key={url}
                  type="button"
                  onClick={() => setImage(url)}
                  aria-label={t("editor.colorImage")}
                  aria-pressed={active}
                  title={usedBy ? `${usedBy.name} — ${t("editor.colorImageUsed")}` : undefined}
                  className={cn(
                    "relative aspect-square overflow-hidden rounded-lg border transition",
                    active ? "ring-2 ring-primary ring-offset-1" : "opacity-80 hover:opacity-100",
                  )}
                >
                  <img
                    src={mediaUrl(url)}
                    alt=""
                    loading="lazy"
                    className={cn("size-full object-cover", usedBy && !active && "opacity-40")}
                  />
                  {usedBy && !active && (
                    <span className="absolute inset-x-0 bottom-0 truncate bg-background/85 px-1 py-0.5 text-center text-[9px] font-bold text-foreground">
                      {t("editor.colorImageUsed")}
                    </span>
                  )}
                  {active && (
                    <span className="absolute inset-0 grid place-items-center bg-primary/25">
                      <span className="grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" aria-hidden />
                      </span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {previewUrl && (
            <div className="flex items-center gap-2 rounded-lg border bg-surface px-2 py-1.5 text-[11px] text-muted-foreground">
              <img
                src={previewUrl}
                alt=""
                className="size-8 shrink-0 rounded-md border object-cover"
              />
              <span className="min-w-0 flex-1 truncate">{t("editor.colorImageSelected")}</span>
              <button
                type="button"
                onClick={() => setImage("")}
                aria-label={t("editor.removeColorImage")}
                title={t("editor.removeColorImage")}
                className="grid size-7 shrink-0 place-items-center rounded-md border text-danger transition hover:bg-danger-soft"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div
            aria-hidden
            className="size-10 shrink-0 rounded-full border-2 border-border shadow-sm"
            style={{ background: cleanHex || "var(--surface-3, #e5e7eb)" }}
          />
          <Button
            type="button"
            disabled={!name.trim()}
            onClick={submit}
            className="h-11 flex-1 rounded-xl font-extrabold md:h-9 md:rounded-lg md:text-xs"
          >
            {editingId ? (
              <Check className="size-4" aria-hidden />
            ) : (
              <Plus className="size-4" aria-hidden />
            )}
            {editingId ? t("common.saveChanges") : t("editor.addColor")}
          </Button>
        </div>
      </div>
    </div>
  );
}
