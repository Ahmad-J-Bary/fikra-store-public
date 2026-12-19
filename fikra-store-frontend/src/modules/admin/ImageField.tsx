import { ImagePlus, Loader2, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { mediaUrl } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";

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
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | undefined>(undefined);
  const src = preview ?? mediaUrl(value);

  const setLocalPreview = (next: string | undefined) => {
    const previous = previewRef.current;
    if (previous?.startsWith("blob:") && previous !== next) URL.revokeObjectURL(previous);
    previewRef.current = next;
    setPreview(next);
  };

  useEffect(() => {
    return () => {
      const previous = previewRef.current;
      if (previous?.startsWith("blob:")) URL.revokeObjectURL(previous);
    };
  }, []);

  const pick = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setLocalPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      const [item] = await app.uploadMedia([file]);
      if (item?.url) onChange(item.url);
      toast.success(t("common.done"));
    } catch (error) {
      setLocalPreview(undefined);
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  useEffect(() => {
    if (!value) return;
    const remote = mediaUrl(value);
    if (!remote || !previewRef.current) {
      setLocalPreview(undefined);
      return;
    }
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (!cancelled) setLocalPreview(undefined);
    };
    image.src = remote;
    return () => {
      cancelled = true;
    };
  }, [value]);

  return (
    <div className={cn("relative grid min-w-0 gap-1", className)}>
      {label && (
        <label htmlFor={inputId} className="text-[11px] font-bold text-muted-foreground">
          {label}
        </label>
      )}
      <input
        ref={input}
        id={inputId}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        tabIndex={-1}
        disabled={busy}
        className="hidden"
        onChange={(event) => {
          void pick(event.target.files);
        }}
      />
      <div className="flex items-center gap-2">
        <label
          htmlFor={busy ? undefined : inputId}
          aria-label={src ? t("imageField.replace") : t("imageField.choose")}
          title={src ? t("imageField.replace") : t("imageField.choose")}
          className={cn(
            "relative grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed bg-surface-muted text-muted-foreground transition hover:border-primary/50 hover:bg-accent/30",
            busy ? "pointer-events-none opacity-60" : "cursor-pointer",
          )}
        >
          {src ? (
            <img
              src={src}
              alt=""
              width={96}
              height={64}
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            (fallback ?? <ImagePlus className="size-4" aria-hidden />)
          )}
          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-card/55">
              <Loader2 className="size-4 animate-spin" aria-hidden />
            </span>
          )}
        </label>
        <div className="grid min-w-0 gap-1">
          <label
            htmlFor={busy ? undefined : inputId}
            className={cn(
              "inline-flex min-h-9 items-center justify-center rounded-lg border bg-surface px-2 text-[11px] font-bold hover:bg-muted",
              busy ? "pointer-events-none opacity-60" : "cursor-pointer",
            )}
          >
            {busy ? t("editor.uploading") : src ? t("imageField.replace") : t("imageField.choose")}
          </label>
          {src && (
            <button
              type="button"
              onClick={() => {
                setLocalPreview(undefined);
                onChange(undefined);
              }}
              disabled={busy}
              aria-label={t("common.remove")}
              className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-danger/30 px-2 text-[11px] font-bold text-danger hover:bg-danger-soft disabled:opacity-60"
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
