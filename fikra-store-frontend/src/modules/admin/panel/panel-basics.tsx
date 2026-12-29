import { Info, Plus } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { PanelSection } from "@/modules/admin/panels";
import type { FormState, PanelSectionKey } from "@/modules/admin/ProductPanel";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { panelFieldClass } from "@/modules/admin/product-panel-fields-b";

const labelClass = "shrink-0 text-[11px] font-bold text-muted-foreground";

type BasicsProps = {
  addCategory: () => void;
  app: ReturnType<typeof useApp>;
  categoryOpen: boolean;
  errors: Partial<Record<keyof FormState, string | undefined>>;
  form: FormState;
  newCategory: string;
  patch: (next: Partial<FormState>) => void;
  sectionProps: (key: PanelSectionKey) => {
    open: boolean;
    onOpenChange: (open: boolean) => void;
  };
  setCategoryOpen: Dispatch<SetStateAction<boolean>>;
  setErrors: Dispatch<SetStateAction<Partial<Record<keyof FormState, string | undefined>>>>;
  setNewCategory: Dispatch<SetStateAction<string>>;
  t: ReturnType<typeof useApp>["t"];
};

export function PanelBasics(props: BasicsProps) {
  const {
    addCategory,
    app,
    categoryOpen,
    errors,
    form,
    newCategory,
    patch,
    sectionProps,
    setCategoryOpen,
    setErrors,
    setNewCategory,
    t,
  } = props;
  return (
    <PanelSection
      icon={<Info className="size-3.5" aria-hidden />}
      title={t("dock.basics")}
      {...sectionProps("basics")}
    >
      <div className="grid gap-1">
        <div className="flex min-w-0 items-center gap-2">
          <label htmlFor="panel-name" className={labelClass}>
            {t("editor.name")} <span className="text-danger">*</span>
          </label>
          <Input
            id="panel-name"
            value={form.name}
            maxLength={80}
            onChange={(event) => {
              patch({ name: event.target.value });
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            placeholder={t("editor.namePlaceholder")}
            className={cn(panelFieldClass, "flex-1", errors.name && "border-danger")}
          />
        </div>
        {errors.name && (
          <p role="alert" className="text-[10px] font-bold text-danger">
            {errors.name}
          </p>
        )}
      </div>

      <div className="grid gap-1">
        <div className="flex min-w-0 items-center gap-2">
          <label htmlFor="panel-barcode" className={labelClass}>
            {t("editor.barcode")}
          </label>
          <Input
            id="panel-barcode"
            value={form.barcode}
            inputMode="numeric"
            onChange={(event) => {
              patch({ barcode: event.target.value });
              if (errors.barcode) setErrors((prev) => ({ ...prev, barcode: undefined }));
            }}
            className={cn("ltr-iso", panelFieldClass, "flex-1", errors.barcode && "border-danger")}
            placeholder="6130000000000"
          />
        </div>
        {errors.barcode && (
          <p role="alert" className="text-[10px] font-bold text-danger">
            {errors.barcode}
          </p>
        )}
      </div>

      <div className="grid gap-1">
        <div className="flex min-w-0 items-center gap-2">
          <label htmlFor="panel-category" className={labelClass}>
            {t("editor.category")} <span className="text-danger">*</span>
          </label>
          <Select
            value={form.category || undefined}
            onValueChange={(value) => {
              patch({ category: value });
              setErrors((prev) => ({ ...prev, category: undefined }));
            }}
          >
            <SelectTrigger
              id="panel-category"
              className={cn(panelFieldClass, "flex-1", errors.category && "border-danger")}
              aria-label={t("editor.category")}
            >
              <SelectValue placeholder={t("dock.noCategory")} />
            </SelectTrigger>
            <SelectContent>
              {app.categories.map((category) => (
                <SelectItem key={category.slug} value={category.slug}>
                  {category.name.ar}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <button
            type="button"
            onClick={() => setCategoryOpen((open) => !open)}
            aria-expanded={categoryOpen}
            aria-label={t("editor.createCategory")}
            title={t("editor.createCategory")}
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-lg border border-dashed text-primary transition hover:border-primary hover:bg-accent/40 md:size-9",
              categoryOpen && "border-primary bg-accent/40",
            )}
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
        {errors.category && (
          <p role="alert" className="text-[10px] font-bold text-danger">
            {errors.category}
          </p>
        )}
        {categoryOpen && (
          <div className="flex items-center gap-1 rounded-lg border border-dashed bg-surface-muted/60 p-1">
            <Input
              autoFocus
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addCategory();
                }
              }}
              placeholder={t("categories.namePlaceholder")}
              className={cn(
                panelFieldClass,
                "flex-1 border-0 bg-transparent px-1.5 shadow-none focus-visible:ring-0",
              )}
            />
            <Button
              size="sm"
              disabled={!newCategory.trim()}
              onClick={addCategory}
              className="h-10 rounded-md px-3 text-[11px] font-bold md:h-9 md:px-2"
            >
              {t("common.add")}
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-1">
        <div className="flex min-w-0 items-start gap-2">
          <label htmlFor="panel-description" className={cn(labelClass, "pt-2.5")}>
            {t("editor.description")}
          </label>
          <Textarea
            id="panel-description"
            value={form.description}
            maxLength={500}
            rows={2}
            onChange={(event) => patch({ description: event.target.value })}
            placeholder={t("editor.descriptionPlaceholder")}
            className="min-h-16 min-w-0 flex-1 text-sm md:min-h-19 md:text-xs"
          />
        </div>
      </div>
    </PanelSection>
  );
}
