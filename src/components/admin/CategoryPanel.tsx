import { Check, Eye, Info, Tags, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import type { Category } from "@/lib/mock";
import { Field } from "@/components/kit";
import { ConfirmDialog } from "@/components/kit";
import { ImageField } from "@/components/admin/ImageField";
import { PanelSection, SwitchRow } from "@/components/admin/panels";
import { AdminSheet } from "@/components/admin/panels";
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
  const [visibleToRetail, setVisibleToRetail] = useState(category?.visibleToRetail ?? true);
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

  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) {
      setError(t("checkout.requiredField"));
      return;
    }
    setSaving(true);
    try {
      await app.saveCategory({
        slug: category?.slug ?? (slugify(name) || `cat-${Date.now()}`),
        name: { ar: name.trim(), en: name.trim() },
        active,
        image,
        visibleToRetail,
        visibleToHalf,
        visibleToWholesale,
        order: category?.order ?? app.categories.length,
      });
      setDirty(false);
      toast.success(t("common.done"));
      onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminSheet
      onClose={close}
      label={category ? t("categories.panelTitle") : t("categories.panelNew")}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:rounded-3xl md:border md:bg-card md:shadow-lift motion-safe:animate-[rise_280ms_ease-out_both]">
        <header className="shrink-0 border-b bg-surface-muted/60 px-3.5 py-3 md:px-3 md:py-2">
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
              className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground md:size-7"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-3.5 pb-5 md:p-3">
          <div className="grid gap-2.5">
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
                  className="h-11 text-base md:h-9 md:text-xs"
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
                label={t("editor.showToRetail")}
                checked={visibleToRetail}
                onChange={(checked) => {
                  setVisibleToRetail(checked);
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
        </div>

        <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t bg-surface-muted/60 p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:flex-nowrap md:p-3">
          <Button
            variant="outline"
            onClick={close}
            className="h-11 rounded-xl px-3 text-xs font-bold text-muted-foreground md:h-10 md:rounded-lg"
          >
            {t("common.cancel")}
          </Button>
          <Button
            onClick={() => void save()}
            disabled={saving}
            className="ms-auto h-11 rounded-xl px-4 text-xs font-extrabold shadow-md shadow-primary/20 md:h-10 md:rounded-lg"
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
    </AdminSheet>
  );
}
