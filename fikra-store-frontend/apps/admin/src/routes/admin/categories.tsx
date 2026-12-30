import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, ChevronUp, GripVertical, Plus, Tags, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRegisterAdminMobileFab } from "@/modules/admin/shell/admin-mobile-fab";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { mediaUrl } from "@/shared/lib/api";
import { cn } from "@/shared/lib/utils";
import type { Category } from "@/shared/lib/mock";
import { AdminPage } from "@/modules/admin/AdminPage";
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
  const dragSlugRef = useRef<string | null>(null);
  const draggedRef = useRef(false);
  const pointerDrag = useRef<{
    slug: string;
    pointerId: number;
    startX: number;
    startY: number;
    active: boolean;
  } | null>(null);
  const stopPointerDrag = useRef<(() => void) | null>(null);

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
  const openNew = useCallback(() => setPanel({ key: `new-${Date.now()}`, slug: null }), []);
  const openEdit = (category: Category) => setPanel({ key: category.slug, slug: category.slug });

  useRegisterAdminMobileFab(openNew, t("categories.add"));

  const saveOrder = (slugs: string[]) => {
    void app
      .reorderCategories(slugs)
      .then(() => toast.success(t("categories.reorderSaved")))
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      );
  };

  const dropOn = (targetSlug: string, fromSlug: string | null) => {
    if (q.trim() || !fromSlug || fromSlug === targetSlug) return;
    const slugs = sorted.map((category) => category.slug);
    const from = slugs.indexOf(fromSlug);
    const to = slugs.indexOf(targetSlug);
    if (from < 0 || to < 0) return;
    slugs.splice(from, 1);
    slugs.splice(to, 0, fromSlug);
    saveOrder(slugs);
  };

  const moveBy = (slug: string, direction: -1 | 1) => {
    if (q.trim()) return;
    const slugs = sorted.map((category) => category.slug);
    const index = slugs.indexOf(slug);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= slugs.length) return;
    const moved = slugs[index];
    const swap = slugs[next];
    if (!moved || !swap) return;
    slugs[index] = swap;
    slugs[next] = moved;
    saveOrder(slugs);
  };

  const resetDrag = () => {
    dragSlugRef.current = null;
    pointerDrag.current = null;
    setDragSlug(null);
    setOverSlug(null);
  };

  const slugFromPoint = (x: number, y: number) => {
    const node = document.elementFromPoint(x, y);
    const item = node instanceof Element ? node.closest("li[data-slug]") : null;
    return item?.getAttribute("data-slug") ?? null;
  };

  const finishPointerDrag = (clientX: number, clientY: number) => {
    const drag = pointerDrag.current;
    stopPointerDrag.current?.();
    stopPointerDrag.current = null;
    if (!drag) return;
    const moved = Math.abs(clientX - drag.startX) >= 8 || Math.abs(clientY - drag.startY) >= 8;
    if (drag.active || moved) {
      draggedRef.current = true;
      const target = slugFromPoint(clientX, clientY);
      if (target) dropOn(target, drag.slug);
    }
    resetDrag();
    window.setTimeout(() => {
      draggedRef.current = false;
    }, 0);
  };

  useEffect(() => () => stopPointerDrag.current?.(), []);

  return (
    <AdminPage
      title={t("categories.title")}
      navCollapsed={Boolean(panel)}
      actions={
        <Button
          onClick={openNew}
          className="h-11 max-md:hidden rounded-xl font-extrabold"
          aria-expanded={Boolean(panel)}
        >
          <Plus className="size-4" aria-hidden />
          {t("categories.add")}
        </Button>
      }
      search={{ value: q, onChange: setQ, placeholder: t("categories.search") }}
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
              <ul className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto pe-1">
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
                      data-slug={category.slug}
                      onClick={() => {
                        if (draggedRef.current) {
                          draggedRef.current = false;
                          return;
                        }
                        openEdit(category);
                      }}
                      onPointerDown={(event) => {
                        if (q.trim() || event.button !== 0) return;
                        if ((event.target as HTMLElement).closest("button")) return;
                        if (
                          event.pointerType === "touch" &&
                          !(event.target as HTMLElement).closest("[data-grip]")
                        ) {
                          return;
                        }
                        stopPointerDrag.current?.();
                        pointerDrag.current = {
                          slug: category.slug,
                          pointerId: event.pointerId,
                          startX: event.clientX,
                          startY: event.clientY,
                          active: false,
                        };
                        const onMove = (moveEvent: PointerEvent) => {
                          const drag = pointerDrag.current;
                          if (!drag || drag.pointerId !== moveEvent.pointerId) return;
                          const moved =
                            Math.abs(moveEvent.clientX - drag.startX) >= 8 ||
                            Math.abs(moveEvent.clientY - drag.startY) >= 8;
                          if (!drag.active && !moved) return;
                          if (!drag.active) {
                            drag.active = true;
                            draggedRef.current = true;
                            dragSlugRef.current = drag.slug;
                            setDragSlug(drag.slug);
                          }
                          const over = slugFromPoint(moveEvent.clientX, moveEvent.clientY);
                          if (over) setOverSlug(over);
                        };
                        const onUp = (upEvent: PointerEvent) => {
                          const drag = pointerDrag.current;
                          if (!drag || drag.pointerId !== upEvent.pointerId) return;
                          finishPointerDrag(upEvent.clientX, upEvent.clientY);
                        };
                        const onCancel = () => {
                          stopPointerDrag.current?.();
                          stopPointerDrag.current = null;
                          resetDrag();
                          window.setTimeout(() => {
                            draggedRef.current = false;
                          }, 0);
                        };
                        window.addEventListener("pointermove", onMove);
                        window.addEventListener("pointerup", onUp);
                        window.addEventListener("pointercancel", onCancel);
                        stopPointerDrag.current = () => {
                          window.removeEventListener("pointermove", onMove);
                          window.removeEventListener("pointerup", onUp);
                          window.removeEventListener("pointercancel", onCancel);
                        };
                      }}
                      className={cn(
                        "flex cursor-grab flex-wrap items-center gap-2 rounded-2xl border bg-card p-3 transition select-none active:cursor-grabbing",
                        "hover:border-primary/40 hover:bg-accent/20",
                        isSelected && "border-primary ring-2 ring-primary/30",
                        isDragging && "opacity-50",
                        isOver && "border-primary ring-2 ring-primary/40",
                      )}
                    >
                      <span
                        data-grip=""
                        className="grid size-8 shrink-0 touch-none place-items-center rounded-lg bg-surface-muted text-muted-foreground"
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
                          disabled={Boolean(q.trim()) || sorted[0]?.slug === category.slug}
                          onClick={(event) => {
                            event.stopPropagation();
                            moveBy(category.slug, -1);
                          }}
                          aria-label={t("categories.moveUp")}
                          className="grid size-9 place-items-center rounded-lg border hover:bg-muted disabled:opacity-40"
                        >
                          <ChevronUp className="size-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          disabled={
                            Boolean(q.trim()) || sorted[sorted.length - 1]?.slug === category.slug
                          }
                          onClick={(event) => {
                            event.stopPropagation();
                            moveBy(category.slug, 1);
                          }}
                          aria-label={t("categories.moveDown")}
                          className="grid size-9 place-items-center rounded-lg border hover:bg-muted disabled:opacity-40"
                        >
                          <ChevronDown className="size-4" aria-hidden />
                        </button>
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
