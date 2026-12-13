import { Check, Eye, Info, Tags, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { mediaUrl } from "@/lib/api";
import type { Category } from "@/lib/mock";
import { Field } from "@/components/kit";
import { ConfirmDialog } from "@/components/kit";
import { ImageField } from "@/components/admin/ImageField";
import { PanelSection, SwitchRow } from "@/components/admin/panels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
        <header className="shrink-0 border-b bg-surface-muted/60 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Tags className="size-3.5" aria-hidden />
            </span>
            <p className="min-w-0 flex-1 truncate text-sm font-black">
              {category ? t("categories.panelTitle") : t("categories.panelNew")}
            </p>
            <button
              type="button"
              onClick={close}
              aria-label={t("dock.close")}
              title={t("dock.close")}
              className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3">
          {image && (
            <img
              src={mediaUrl(image)}
              alt=""
              loading="lazy"
              className="aspect-[16/9] w-full shrink-0 rounded-2xl border object-cover"
            />
          )}

          <PanelSection icon={<Info className="size-3.5" aria-hidden />} title={t("dock.basics")}>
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
                className="h-9 text-xs"
              />
            </Field>

            <ImageField
              value={image}
              onChange={(url) => {
                setImage(url);
                patch();
              }}
              label={t("categories.image")}
            />
          </PanelSection>

          <PanelSection
            icon={<Eye className="size-3.5" aria-hidden />}
            title={t("categories.visibility")}
            defaultOpen={false}
          >
            <SwitchRow
              label={t("categories.active")}
              checked={active}
              onChange={(checked) => {
                setActive(checked);
                patch();
              }}
            />
            <SwitchRow
              label={t("categories.showToHalf")}
              checked={visibleToHalf}
              onChange={(checked) => {
                setVisibleToHalf(checked);
                patch();
              }}
            />
            <SwitchRow
              label={t("categories.showToWholesale")}
              checked={visibleToWholesale}
              onChange={(checked) => {
                setVisibleToWholesale(checked);
                patch();
              }}
            />
          </PanelSection>
        </div>

        <footer className="flex shrink-0 items-center gap-2 border-t bg-surface-muted/60 p-3">
          <Button
            variant="outline"
            onClick={close}
            className="h-10 rounded-lg px-3 text-xs font-bold text-muted-foreground"
          >
            {t("common.cancel")}
          </Button>
          <Button
            onClick={save}
            className="ms-auto h-10 rounded-lg px-4 text-xs font-extrabold shadow-md shadow-primary/20"
          >
            <Check className="size-4" aria-hidden />
            {t("common.save")}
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
