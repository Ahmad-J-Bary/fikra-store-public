import { createFileRoute } from "@tanstack/react-router";
import { GripVertical, Plus, Tags, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { mediaUrl } from "@/shared/lib/api";
import { cn } from "@/shared/lib/utils";
import type { Category } from "@/shared/lib/mock";
import { AdminPage } from "@/modules/admin/AdminPage";
import { AdminSearch } from "@/modules/admin/AdminToolbar";
import { CategoryPanel } from "@/modules/admin/CategoryPanel";
import { ConfirmDialog, EmptyState } from "@/shared/kit";
import { Button } from "@/shared/ui/button";

export const Route = createFileRoute("/admin/categories")({
  head: () => ({ meta: [{ title: "الأقسام | إدارة المتجر" }] }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const app = useApp();
  const { t } = app;
  const [panel, setPanel] = useState<{ key: string; slug: string | null } | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [dragSlug, setDragSlug] = useState<string | null>(null);
  const [overSlug, setOverSlug] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const sorted = [...app.categories].sort((a, b) => a.order - b.order);
  const visible = sorted.filter((category) => {
    if (!q.trim()) return true;
    const needle = q.trim().toLowerCase();
    return (
      category.name.ar.toLowerCase().includes(needle) ||
      category.name.ar.toLowerCase().includes(needle)
    );
  });
  const selectedSlug = panel?.slug ?? null;
  const openNew = () => setPanel({ key: `new-${Date.now()}`, slug: null });
  const openEdit = (category: Category) => setPanel({ key: category.slug, slug: category.slug });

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
    <AdminPage
      title={t("categories.title")}
      navCollapsed={Boolean(panel)}
      actions={
        <Button
          onClick={openNew}
          className="h-11 rounded-xl font-extrabold"
          aria-expanded={Boolean(panel)}
        >
          <Plus className="size-4" aria-hidden />
          {t("categories.add")}
        </Button>
      }
      toolbar={<AdminSearch value={q} onChange={setQ} placeholder={t("categories.search")} />}
    >
      <div dir="ltr" className="flex min-h-0 flex-1 flex-col gap-2 md:flex-row md:items-stretch">
        {panel && (
          <CategoryPanel
            key={panel.key}
            category={
              panel.slug ? (sorted.find((category) => category.slug === panel.slug) ?? null) : null
            }
            onClose={() => setPanel(null)}
            onSaved={() => setPanel(null)}
          />
        )}

        <div
          dir={app.isRtl ? "rtl" : "ltr"}
          className="order-2 flex min-h-0 min-w-0 flex-1 flex-col"
        >
          {sorted.length === 0 ? (
            <EmptyState
              icon={<Tags className="size-6" />}
              title={t("categories.empty")}
              body={t("categories.emptyBody")}
              action={<Button onClick={openNew}>{t("categories.add")}</Button>}
            />
          ) : (
            <>
              <ul
                className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto pe-1"
                onDragLeave={() => setOverSlug(null)}
              >
                {visible.map((category) => {
                  const count = app.products.filter(
                    (product) => product.category === category.slug,
                  ).length;
                  const isDragging = dragSlug === category.slug;
                  const isOver = overSlug === category.slug && dragSlug !== category.slug;
                  const isSelected = selectedSlug === category.slug;
                  return (
                    <li
                      key={category.slug}
                      draggable
                      onClick={() => openEdit(category)}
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
                        "hover:border-primary/40 hover:bg-accent/20",
                        isSelected && "border-primary ring-2 ring-primary/30",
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
                        <span className="size-10 shrink-0 overflow-hidden rounded-lg border">
                          <img
                            src={mediaUrl(category.image)}
                            alt=""
                            width={40}
                            height={40}
                            decoding="async"
                            className="size-full object-cover"
                          />
                        </span>
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{category.name.ar}</p>
                        <p className="text-[11px] text-muted-foreground">
                          <span className="ltr-iso">{count}</span> {t("categories.products")}
                          {!category.active && ` · ${t("status.draft")}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setDeleting(category);
                          }}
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
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("categories.deleteTitle")}
        body={t("categories.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          const slug = deleting.slug;
          app
            .deleteCategory(slug)
            .then(() => {
              if (panel?.slug === slug) setPanel(null);
              toast.success(t("common.done"));
            })
            .catch((error: unknown) =>
              toast.error(error instanceof Error ? error.message : t("common.error")),
            );
        }}
      />
    </AdminPage>
  );
}
