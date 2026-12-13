import { Check, Info, Tags, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { mediaUrl } from "@/lib/api";
import type { Category } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { ConfirmDialog, Field } from "@/components/kit";
import { ImageField } from "@/components/admin/ImageField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Side panel with one category. A null category means a new one.
 * It replaces the old add/edit dialogs.
 */
export function CategoryPanel({
  category = null,
  onClose,
  onSaved,
}: {
  category?: Category | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const app = useApp();
  const { t } = app;
  const [name, setName] = useState(category?.name[app.lang] ?? category?.name.ar ?? "");
  const [image, setImage] = useState<string | undefined>(category?.image);
  const [active, setActive] = useState(category?.active ?? true);
  const [visibleToHalf, setVisibleToHalf] = useState(category?.visibleToHalf ?? true);
  const [visibleToWholesale, setVisibleToWholesale] = useState(
    category?.visibleToWholesale ?? true,
  );
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [leaveDialog, setLeaveDialog] = useState(false);

  const patch = () => setDirty(true);

  const close = () => {
    if (dirty) {
      setLeaveDialog(true);
      return;
    }
    onClose();
  };

  const save = () => {
    if (!name.trim()) {
      setError(t("checkout.requiredField"));
      return;
    }
    app.saveCategory({
      slug: category?.slug ?? (slugify(name) || `cat-${Date.now()}`),
      name: { ar: name.trim(), en: name.trim() },
      active,
      image,
      visibleToHalf,
      visibleToWholesale,
      order: category?.order ?? app.categories.length,
    });
    setDirty(false);
    toast.success(t("common.done"));
    onSaved();
  };

  return (
    <aside
      dir={app.isRtl ? "rtl" : "ltr"}
      className="order-1 flex w-full shrink-0 flex-col md:w-[25rem]"
    >
      <div className="flex min-h-0 max-h-[70vh] flex-col overflow-hidden rounded-3xl border bg-card shadow-lift md:max-h-none md:flex-1 motion-safe:animate-[rise_280ms_ease-out_both]">
        <header className="flex shrink-0 items-center gap-2 border-b px-3 py-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Tags className="size-4" aria-hidden />
          </span>
          <p className="truncate text-sm font-black">
            {category ? t("categories.panelTitle") : t("categories.panelNew")}
          </p>
          <button
            type="button"
            onClick={close}
            aria-label={t("dock.close")}
            title={t("dock.close")}
            className="ms-auto grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <div className="grid gap-3">
            {image && (
              <img
                src={mediaUrl(image)}
                alt=""
                loading="lazy"
                className="aspect-[16/9] w-full rounded-2xl border object-cover"
              />
            )}

            <section className="rounded-2xl border bg-surface p-3.5">
              <div className="flex items-center gap-2">
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <Info className="size-4" aria-hidden />
                </span>
                <h3 className="text-xs font-black uppercase tracking-wide text-muted-foreground">
                  {t("dock.basics")}
                </h3>
              </div>
              <div className="mt-3 grid gap-3">
                <Field
                  label={t("categories.name")}
                  htmlFor="category-panel-name"
                  required
                  error={error ?? undefined}
                >
                  <Input
                    id="category-panel-name"
                    value={name}
                    maxLength={60}
                    onChange={(event) => {
                      setName(event.target.value);
                      setError(null);
                      patch();
                    }}
                    placeholder={t("categories.namePlaceholder")}
                    className="h-11"
                  />
                </Field>

                <ImageField
                  value={image}
                  onChange={(url) => {
                    setImage(url);
                    patch();
                  }}
                  label={t("categories.image")}
                  hint={t("imageField.hint")}
                />

                <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                  <span className="grid gap-0.5">
                    <span>{t("categories.active")}</span>
                    <span className="text-[11px] font-normal leading-snug text-muted-foreground">
                      {active ? t("categories.activeHint") : t("categories.hiddenHint")}
                    </span>
                  </span>
                  <Switch
                    checked={active}
                    onCheckedChange={(checked) => {
                      setActive(checked);
                      patch();
                    }}
                  />
                </label>

                <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                  <span className="grid gap-0.5">
                    <span>{t("categories.showToHalf")}</span>
                    <span className="text-[11px] font-normal leading-snug text-muted-foreground">
                      {t("categories.showTiersHint")}
                    </span>
                  </span>
                  <Switch
                    checked={visibleToHalf}
                    onCheckedChange={(checked) => {
                      setVisibleToHalf(checked);
                      patch();
                    }}
                  />
                </label>

                <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                  <span className="grid gap-0.5">
                    <span>{t("categories.showToWholesale")}</span>
                    <span className="text-[11px] font-normal leading-snug text-muted-foreground">
                      {t("categories.showTiersHint")}
                    </span>
                  </span>
                  <Switch
                    checked={visibleToWholesale}
                    onCheckedChange={(checked) => {
                      setVisibleToWholesale(checked);
                      patch();
                    }}
                  />
                </label>
              </div>
            </section>
          </div>
        </div>

        <footer className="flex gap-2 border-t bg-card/95 p-3">
          <Button onClick={save} className={cn("h-11 flex-1 rounded-xl font-extrabold")}>
            <Check className="size-4" aria-hidden />
            {t("common.save")}
          </Button>
          <Button
            variant="ghost"
            onClick={close}
            className="h-11 rounded-xl px-3 text-muted-foreground"
          >
            {t("common.cancel")}
          </Button>
        </footer>
      </div>

      <ConfirmDialog
        open={leaveDialog}
        onOpenChange={setLeaveDialog}
        title={t("editor.unsavedTitle")}
        body={t("editor.unsavedBody")}
        confirmLabel={t("dock.discard")}
        destructive
        onConfirm={onClose}
      />
    </aside>
  );
}
