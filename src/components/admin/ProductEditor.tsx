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
import { buildDraftProduct, emptyForm, uploadEditorMedia, validateProductForm, wrapDescription, type FormState } from "@/components/admin/product-editor-utils";
import { ProductEditor_adminPart1 } from "@/components/admin/parts/ProductEditor_admin/ProductEditor_adminPart1";
import { ProductEditor_adminPart2 } from "@/components/admin/parts/ProductEditor_admin/ProductEditor_adminPart2";
import { ProductEditor_adminPart3 } from "@/components/admin/parts/ProductEditor_admin/ProductEditor_adminPart3";
import { ProductEditor_adminPart4 } from "@/components/admin/parts/ProductEditor_admin/ProductEditor_adminPart4";
import { ProductEditor_adminPart5 } from "@/components/admin/parts/ProductEditor_admin/ProductEditor_adminPart5";
export function ProductEditor({ initial }: { initial?: Product }) {
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const isEdit = Boolean(initial);

  const [form, setForm] = useState<FormState>({
    images: initial?.images ?? [],
    videoUrl: initial?.videoUrl ?? "",
    name: initial?.name[app.lang] ?? "",
    description: initial?.description[app.lang] ?? "",
    category: initial?.category ?? "",
    hues: initial?.hues ?? [],
    price: initial ? String(initial.priceUsd) : "",
    wholesalePrice: initial?.wholesalePrice != null ? String(initial.wholesalePrice) : "",
    halfWholesalePrice:
      initial?.halfWholesalePrice != null ? String(initial.halfWholesalePrice) : "",
    halfMinQty: initial?.halfWholesaleMinQty != null ? String(initial.halfWholesaleMinQty) : "",
    wholesaleMinQty: initial?.wholesaleMinQty != null ? String(initial.wholesaleMinQty) : "",
    visibleToHalf: initial?.visibleToHalf ?? true,
    visibleToWholesale: initial?.visibleToWholesale ?? true,
    discountOn: Boolean(initial?.discount),
    discountType: initial?.discount?.type ?? "percent",
    discountValue: initial ? String(initial.discount?.value ?? "") : "",
    availability: initial?.availability ?? "available",
    status: initial?.status ?? "draft",
    featured: initial?.featured ?? false,
    isNew: initial?.isNew ?? true,
    barcode: initial?.barcode ?? "",
    internalNote: initial?.internalNote ?? "",
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof FormState | "summary", string | undefined>>
  >({});
  const [settled, setSettled] = useState(false);
  const [autosave, setAutosave] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [leaveDialog, setLeaveDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [uploading, setUploading] = useState<{
    done: number;
    total: number;
    failed: boolean;
  } | null>(null);
  const summaryRef = useRef<HTMLDivElement | null>(null);

  const patch = (next: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...next }));
    setDirty(true);
    if (settled) setAutosave(t("editor.draftSaved"));
  };

  useEffect(() => {
    if (!dirty) return;
    const id = window.setTimeout(() => {
      setAutosave(t("editor.draftSaved"));
    }, 900);
    return () => window.clearTimeout(id);
  }, [dirty, t]);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const draftProduct = useMemo<Product>(() => buildDraftProduct(form, initial, t, app.categories), [form, initial, t, app.categories]);

  const validate = () => {
    const next = validateProductForm(form, t);
    setErrors(next);
    return next;
  };

  const save = async (status: ProductStatus) => {
    const next = validate();
    if (Object.keys(next).length > 0) {
      toast.error(t("editor.errorSummary"));
      setForm((prev) => ({ ...prev, status }));
      window.setTimeout(() => {
        summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        summaryRef.current?.focus();
      }, 40);
      return;
    }
    const product: Product = {
      ...draftProduct,
      id: initial?.id ?? `p-${Date.now().toString(36)}`,
      status,
      barcode: form.barcode || undefined,
      internalNote: form.internalNote || undefined,
    };
    let saved: Product;
    try {
      saved = await app.saveProduct(product);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
      return;
    }
    setDirty(false);
    setSettled(true);
    toast.success(t("editor.savedToast"), {
      action: {
        label: t("editor.viewOnStore"),
        onClick: () => void navigate({ to: "/product/$", params: { _splat: saved.slug } }),
      },
      cancel: {
        label: t("editor.addAnother"),
        onClick: () => {
          setForm(emptyForm());
          setSettled(false);
          if (isEdit) void navigate({ to: "/admin/products" });
        },
      },
    });
    if (!isEdit) void navigate({ to: "/admin/products" });
  };

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save("draft");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  const imagesInput = useRef<HTMLInputElement | null>(null);
  const videoInput = useRef<HTMLInputElement | null>(null);

  /** Send the chosen files to the API, then keep the returned media URLs. */
  const uploadFiles = async (files: FileList | null) => {
    await uploadEditorMedia({
      files,
      images: form.images,
      videoUrl: form.videoUrl,
      uploadMedia: app.uploadMedia,
      patch,
      setUploading,
      toast,
      t,
    });
  };

  const wrapSelection = (before: string, after: string) => {
    wrapDescription(form.description, before, after, patch);
  };

  return (
    <AdminShell
      title={isEdit ? t("editor.editTitle") : t("editor.newTitle")}
      description={form.name || t("editor.descriptionPlaceholder")}
      wide
      breadcrumb={
        <nav
          aria-label={t("admin.area")}
          className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"
        >
          <Link to="/admin" className="hover:text-foreground">
            {t("admin.navHome")}
          </Link>
          <span aria-hidden>›</span>
          <Link to="/admin/products" className="hover:text-foreground">
            {t("adminProducts.title")}
          </Link>
          <span aria-hidden>›</span>
          <span className="line-clamp-1 font-bold text-foreground">
            {form.name || t("editor.newTitle")}
          </span>
        </nav>
      }
      action={
        <div className="flex flex-wrap items-center gap-2">
          {autosave && (
            <span
              aria-live="polite"
              className="hidden text-[11px] font-bold text-muted-foreground sm:inline"
            >
              {autosave}
            </span>
          )}
          <Button variant="outline" onClick={() => save("draft")} className="h-11 rounded-xl">
            <Save className="size-4" aria-hidden />
            {t("common.saveDraft")}
          </Button>
          <Button onClick={() => save("active")} className="h-11 rounded-xl font-extrabold">
            {t("common.publish")}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t("common.more")}
              className="grid size-11 place-items-center rounded-xl border bg-surface hover:bg-muted"
            >
              <MoreHorizontal className="size-5" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {isEdit && initial && (
                <DropdownMenuItem
                  onSelect={() => {
                    app.duplicateProduct(initial.id);
                    toast.success(t("adminProducts.duplicate"));
                    void navigate({ to: "/admin/products" });
                  }}
                >
                  {t("adminProducts.duplicate")}
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-danger"
                disabled={!isEdit}
                onSelect={() => window.setTimeout(() => setDeleteDialog(true), 0)}
              >
                <Trash2 className="size-4" aria-hidden />
                {t("common.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      }
    >
      <ProductEditor_adminPart5 {...{ app, categoryDialog, deleteDialog, dirty, errors, form, imagesInput, initial, isEdit, leaveDialog, navigate, newCategory, patch, save, setCategoryDialog, setDeleteDialog, setDirty, setErrors, setLeaveDialog, setNewCategory, settled, summaryRef, t, uploadFiles, uploading, videoInput, wrapSelection }} />
    </AdminShell>
  );
}
