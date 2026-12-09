import { ImagePlus, Loader2, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { mediaUrl } from "@/lib/api";
import { useApp } from "@/lib/app-state";
import { cn } from "@/lib/utils";

/**
 * Upload or clear one image through the media API.
 * The value is the media path, for example `/media/abc.png`.
 */
export function ImageField({
  value,
  onChange,
  label,
  hint,
  fallback,
  className,
}: {
  value?: string | undefined;
  onChange: (url: string | undefined) => void;
  label?: string | undefined;
  hint?: string | undefined;
  fallback?: ReactNode;
  className?: string | undefined;
}) {
  const app = useApp();
  const { t } = app;
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const src = mediaUrl(value);

  const pick = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const [item] = await app.uploadMedia([file]);
      if (item?.url) onChange(item.url);
      toast.success(t("common.done"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn("grid min-w-0 gap-1", className)}>
      {label && (
        <span className="text-[11px] font-bold text-muted-foreground">{label}</span>
      )}
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        onChange={(event) => {
          void pick(event.target.files);
          event.target.value = "";
        }}
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          aria-label={src ? t("imageField.replace") : t("editor.chooseFiles")}
          title={src ? t("imageField.replace") : t("editor.chooseFiles")}
          className="relative grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed bg-surface-muted text-muted-foreground transition hover:border-primary/50 hover:bg-accent/30 disabled:opacity-60"
        >
          {src ? (
            <img src={src} alt="" loading="lazy" className="size-full object-cover" />
          ) : busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            (fallback ?? <ImagePlus className="size-4" aria-hidden />)
          )}
        </button>
        <div className="grid min-w-0 gap-1">
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className="min-h-9 rounded-lg border bg-surface px-2 text-[11px] font-bold hover:bg-muted disabled:opacity-60"
          >
            {busy ? t("editor.uploading") : src ? t("imageField.replace") : t("editor.chooseFiles")}
          </button>
          {src && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              aria-label={t("common.remove")}
              className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-danger/30 px-2 text-[11px] font-bold text-danger hover:bg-danger-soft"
            >
              <X className="size-3" aria-hidden />
              {t("common.remove")}
            </button>
          )}
          {hint && <span className="text-[10px] text-muted-foreground">{hint}</span>}
        </div>
      </div>
    </div>
  );
}
