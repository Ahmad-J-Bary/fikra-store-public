import { createFileRoute, Link } from "@tanstack/react-router";
import { GripVertical, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { mediaUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Category } from "@/lib/mock";
import { AdminShell } from "@/components/admin/AdminShell";
import { ImageField } from "@/components/admin/ImageField";
import { ConfirmDialog, EmptyState, Field } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/admin/categories")({
  head: () => ({ meta: [{ title: "الأقسام | إدارة المتجر" }] }),
  component: CategoriesPage,
});

function CategoryDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: Category | null;
}) {
  const app = useApp();
  const { t } = app;
  const [name, setName] = useState(editing?.name[app.lang] ?? "");
  const [active, setActive] = useState(editing?.active ?? true);
  const [image, setImage] = useState<string | undefined>(editing?.image);
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? t("categories.edit") : t("categories.add")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <Field
            label={t("categories.name")}
            htmlFor="category-name"
            required
            error={error ?? undefined}
          >
            <Input
              id="category-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
              placeholder={t("categories.namePlaceholder")}
              className="h-11"
            />
          </Field>
          <ImageField
            value={image}
            onChange={setImage}
            label={t("categories.image")}
            hint={t("imageField.hint")}
          />
          <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
            {t("categories.active")}
            <Switch checked={active} onCheckedChange={setActive} />
          </label>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={() => {
              if (!name.trim()) {
                setError(t("checkout.requiredField"));
                return;
              }
              const slug =
                editing?.slug ??
                name
                  .trim()
                  .toLowerCase()
                  .replace(/[^\p{L}\p{N}]+/gu, "-")
                  .replace(/^-+|-+$/g, "");
              app.saveCategory({
                slug: slug || `cat-${Date.now()}`,
                name: { ar: name.trim(), en: name.trim() },
                active,
                image,
                order: editing?.order ?? app.categories.length,
              });
              toast.success(t("common.done"));
              onOpenChange(false);
            }}
          >
            {t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CategoriesPage() {
  const app = useApp();
  const { t } = app;
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [dragSlug, setDragSlug] = useState<string | null>(null);
  const [overSlug, setOverSlug] = useState<string | null>(null);

  const sorted = [...app.categories].sort((a, b) => a.order - b.order);

  const dropOn = (targetSlug: string, fromSlug: string | null) => {
    if (!fromSlug || fromSlug === targetSlug) return;
    const slugs = sorted.map((category) => category.slug).filter((slug) => slug !== fromSlug);
    const target = slugs.indexOf(targetSlug);
    if (target < 0) return;
    slugs.splice(target, 0, fromSlug);
    app.reorderCategories(slugs);
    toast.success(t("categories.reorderSaved"));
  };

  const resetDrag = () => {
    setDragSlug(null);
    setOverSlug(null);
  };

  return (
    <AdminShell
      title={t("categories.title")}
      description={t("categories.body")}
      breadcrumb={
        <nav
          aria-label={t("admin.area")}
          className="flex items-center gap-1 text-xs text-muted-foreground"
        >
          <Link to="/admin" className="hover:text-foreground">
            {t("admin.navHome")}
          </Link>
          <span aria-hidden>›</span>
          <span className="font-bold text-foreground">{t("categories.title")}</span>
        </nav>
      }
      action={
        <Button onClick={() => setAdding(true)} className="h-11 rounded-xl font-extrabold">
          <Plus className="size-4" aria-hidden />
          {t("categories.add")}
        </Button>
      }
    >
      {sorted.length === 0 ? (
        <EmptyState
          icon={<Tags className="size-6" />}
          title={t("categories.empty")}
          body={t("categories.emptyBody")}
          action={<Button onClick={() => setAdding(true)}>{t("categories.add")}</Button>}
        />
      ) : (
        <>
          <p className="mb-2 flex items-center gap-1 text-[11px] text-muted-foreground">
            <GripVertical className="size-3" aria-hidden />
            {t("categories.dragHint")}
          </p>
          <ul className="grid gap-2" onDragLeave={() => setOverSlug(null)}>
            {sorted.map((category) => {
              const count = app.products.filter(
                (product) => product.category === category.slug,
              ).length;
              const isDragging = dragSlug === category.slug;
              const isOver = overSlug === category.slug && dragSlug !== category.slug;
              return (
                <li
                  key={category.slug}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", category.slug);
                    setDragSlug(category.slug);
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                    if (overSlug !== category.slug) setOverSlug(category.slug);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const from = dragSlug ?? event.dataTransfer.getData("text/plain");
                    dropOn(category.slug, from);
                    resetDrag();
                  }}
                  onDragEnd={resetDrag}
                  className={cn(
                    "flex cursor-grab flex-wrap items-center gap-2 rounded-2xl border bg-card p-3 transition active:cursor-grabbing",
                    isDragging && "opacity-50",
                    isOver && "border-primary ring-2 ring-primary/40",
                  )}
                >
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-muted text-muted-foreground"
                    aria-hidden
                  >
                    <GripVertical className="size-4" />
                  </span>
                  {category.image ? (
                    <img
                      src={mediaUrl(category.image)}
                      alt=""
                      loading="lazy"
                      className="size-10 shrink-0 rounded-lg border object-cover"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{category.name[app.lang]}</p>
                    <p className="text-[11px] text-muted-foreground">
                      <span className="ltr-iso">{count}</span> {t("categories.products")}
                      {!category.active && ` · ${t("status.draft")}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing(category)}
                      aria-label={t("categories.edit")}
                      className="grid size-9 place-items-center rounded-lg border bg-surface hover:bg-muted"
                    >
                      <Pencil className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(category)}
                      aria-label={t("common.delete")}
                      className="grid size-9 place-items-center rounded-lg border border-danger/30 text-danger hover:bg-danger-soft"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}


      {adding && <CategoryDialog open onOpenChange={(open) => !open && setAdding(false)} />}
      {editing && (
        <CategoryDialog
          key={editing.slug}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          editing={editing}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("categories.deleteTitle")}
        body={t("categories.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={() => {
          if (deleting) app.deleteCategory(deleting.slug);
          toast.success(t("common.done"));
        }}
      />
    </AdminShell>
  );
}
