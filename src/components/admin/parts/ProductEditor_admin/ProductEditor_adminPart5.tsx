// @ts-nocheck
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bold,
  Check,
  ChevronDown,
  CornerDownLeft,
  ImagePlus,
  Link2,
  List,
  MoreHorizontal,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { mediaUrl } from "@/lib/api";
import { convert, formatAmount } from "@/lib/format";
import { type Availability, type Discount, type Product, type ProductStatus } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { AdminShell } from "./AdminShell";
import { ConfirmDialog, DiscountPreview, Field } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { autoSlug, num, type FormState } from "@/components/admin/product-editor-utils";

import { ProductEditor_adminPart1 } from "./ProductEditor_adminPart1";
import { ProductEditor_adminPart2 } from "./ProductEditor_adminPart2";
import { ProductEditor_adminPart3 } from "./ProductEditor_adminPart3";
import { ProductEditor_adminPart4 } from "./ProductEditor_adminPart4";

export function ProductEditor_adminPart5(props: Record<string, any>) {
  const { app, categoryDialog, deleteDialog, dirty, errors, form, imagesInput, initial, isEdit, leaveDialog, navigate, newCategory, patch, save, setCategoryDialog, setDeleteDialog, setDirty, setErrors, setLeaveDialog, setNewCategory, settled, summaryRef, t, uploadFiles, uploading, videoInput, wrapSelection } = props;
  return (
    <>
<div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-3">
          <ProductEditor_adminPart1 {...{ app, errors, form, patch, setCategoryDialog, setErrors, settled, summaryRef, t, wrapSelection }} />

          <ProductEditor_adminPart2 {...{ app, form, imagesInput, patch, t, uploadFiles, uploading, videoInput }} />

          <ProductEditor_adminPart3 {...{ app, errors, form, patch, setErrors, t }} />

          <ProductEditor_adminPart4 {...{ app, errors, form, patch, setErrors, t }} />
        </div>

        <aside className="grid content-start gap-3 lg:sticky lg:top-24 lg:self-start">
          {isEdit && (
            <section className="rounded-3xl border bg-card p-4">
              <details className="group">
                <summary className="flex cursor-pointer items-center justify-between text-sm font-black">
                  {t("editor.activity")}
                  <ChevronDown className="size-4 transition group-open:rotate-180" aria-hidden />
                </summary>
                <ul className="mt-2 grid gap-1.5 text-[11px] text-muted-foreground">
                  {app.activity.slice(0, 3).map((entry) => (
                    <li key={entry.id}>
                      {entry.action[app.lang]} — {app.date(entry.at)}
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          )}

          <p className="rounded-xl border border-dashed p-2.5 text-center text-[10px] text-muted-foreground">
            {t("editor.keyboardHint")}
          </p>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-13 z-30 flex items-center gap-2 border-t bg-background/95 px-3 py-2 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => save("draft")}
          className="min-h-11 flex-1 rounded-xl border bg-surface text-xs font-bold"
        >
          {t("common.saveDraft")}
        </button>
        <button
          type="button"
          onClick={() => save("active")}
          className="min-h-11 flex-1 rounded-xl bg-primary text-xs font-bold text-primary-foreground"
        >
          {t("common.publish")}
        </button>
      </div>

      <Dialog open={categoryDialog} onOpenChange={setCategoryDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("editor.createCategory")}</DialogTitle>
          </DialogHeader>
          <Field label={t("categories.name")} htmlFor="new-category" required>
            <Input
              id="new-category"
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              className="h-11"
              placeholder={t("categories.namePlaceholder")}
            />
          </Field>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCategoryDialog(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              disabled={!newCategory.trim()}
              onClick={() => {
                const slug = slugify(newCategory);
                app.saveCategory({
                  slug: slug || `cat-${Date.now()}`,
                  name: { ar: newCategory, en: newCategory },
                  active: true,
                  order: app.categories.length,
                });
                patch({ category: slug });
                setNewCategory("");
                setCategoryDialog(false);
                toast.success(t("common.done"));
              }}
            >
              {t("common.add")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={leaveDialog}
        onOpenChange={setLeaveDialog}
        title={t("editor.unsavedTitle")}
        body={t("editor.unsavedBody")}
        confirmLabel={t("editor.leave")}
        destructive
        onConfirm={() => {
          setDirty(false);
          void navigate({ to: "/admin/products" });
        }}
      />

      <ConfirmDialog
        open={deleteDialog}
        onOpenChange={setDeleteDialog}
        title={t("adminProducts.deleteTitle")}
        body={t("adminProducts.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        requireText={form.name.trim()}
        onConfirm={() => {
          const id = initial?.id;
          const done = () => {
            setDirty(false);
            toast.success(t("common.done"));
            void navigate({ to: "/admin/products" });
          };
          if (!id) {
            done();
            return;
          }
          app
            .deleteProduct(id)
            .then(done)
            .catch((error: unknown) =>
              toast.error(error instanceof Error ? error.message : t("editor.uploadFailed")),
            );
        }}
      />

      <div className="mt-3 flex justify-start lg:hidden">
        <Link
          to="/admin/products"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border bg-surface px-3 text-xs font-bold"
          onClick={(event) => {
            if (!dirty) return;
            event.preventDefault();
            setLeaveDialog(true);
          }}
        >
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
          {t("adminProducts.title")}
        </Link>
      </div>
    </>
  );
}
