import {
  Ban,
  Boxes,
  Check,
  CircleMinus,
  ImagePlus,
  Info,
  Package,
  Play,
  Sparkles,
  Tags,
  Truck,
  Upload,
  Video,
  Wallet,
  X,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { mediaUrl } from "@/lib/api";
import { currencySymbol, formatMoneyLabel } from "@/lib/format";
import type { Availability, Discount, Product, ProductStatus } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { ConfirmDialog, Field } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { AdminSheet, PanelSection, SwitchRow } from "@/components/admin/panels";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AvailabilitySegmented, BlockTitle, ToggleRow } from "@/components/admin/product-panel-fields-a";
import { PriceField, DiscountBlock } from "@/components/admin/product-panel-fields-b";
import { buildPanelProduct, computePanelPrices, emptyForm, num, slugify, uploadPanelMedia, validatePanelForm } from "@/components/admin/product-panel-utils";
import { ProductPanel_adminPart1 } from "@/components/admin/parts/ProductPanel_admin/ProductPanel_adminPart1";
import { ProductPanel_adminPart2 } from "@/components/admin/parts/ProductPanel_admin/ProductPanel_adminPart2";
import { ProductPanel_adminPart3 } from "@/components/admin/parts/ProductPanel_admin/ProductPanel_adminPart3";
interface FormState {
  images: string[];
  videoUrl: string;
  name: string;
  description: string;
  category: string;
  price: string;
  halfWholesalePrice: string;
  wholesalePrice: string;
  halfMinQty: string;
  wholesaleMinQty: string;
  visibleToRetail: boolean;
  visibleToHalf: boolean;
  visibleToWholesale: boolean;
  discountOn: boolean;
  discountType: "amount" | "percent";
  discountValue: string;
  halfDiscountOn: boolean;
  halfDiscountType: "amount" | "percent";
  halfDiscountValue: string;
  wholesaleDiscountOn: boolean;
  wholesaleDiscountType: "amount" | "percent";
  wholesaleDiscountValue: string;
  availability: Availability;
  featured: boolean;
  isNew: boolean;
  barcode: string;
}
type PanelSectionKey = "basics" | "media" | "retail" | "half" | "wholesale" | "extras";
export function ProductPanel({
  product = null,
  duplicate = false,
  onClose,
  onSaved,
}: {
  product?: Product | null;
  duplicate?: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const app = useApp();
  const { t } = app;
  const [form, setForm] = useState<FormState>(() => {
    if (!product) return emptyForm();
    return {
      images: product.images ?? [],
      videoUrl: product.videoUrl ?? "",
      name: product.name?.ar ?? product.name?.[app.lang] ?? "",
      description: product.description?.ar ?? product.description?.[app.lang] ?? "",
      category: product.category ?? "",
      price: product.priceUsd != null ? String(product.priceUsd) : "",
      halfWholesalePrice:
        product.halfWholesalePrice != null ? String(product.halfWholesalePrice) : "",
      wholesalePrice: product.wholesalePrice != null ? String(product.wholesalePrice) : "",
      halfMinQty: product.halfWholesaleMinQty != null ? String(product.halfWholesaleMinQty) : "",
      wholesaleMinQty: product.wholesaleMinQty != null ? String(product.wholesaleMinQty) : "",
      visibleToRetail: product.visibleToRetail ?? true,
      visibleToHalf: product.visibleToHalf ?? true,
      visibleToWholesale: product.visibleToWholesale ?? true,
      discountOn: Boolean(product.discount),
      discountType: product.discount?.type ?? "percent",
      discountValue: product.discount ? String(product.discount.value) : "",
      halfDiscountOn: false,
      halfDiscountType: "percent",
      halfDiscountValue: "",
      wholesaleDiscountOn: false,
      wholesaleDiscountType: "percent",
      wholesaleDiscountValue: "",
      availability: product.availability ?? "available",
      featured: product.featured ?? false,
      isNew: product.isNew ?? true,
      barcode: product.barcode ?? "",
    };
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string | undefined>>>({});
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [leaveDialog, setLeaveDialog] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [openSection, setOpenSection] = useState<PanelSectionKey | null>("basics");
  const sectionProps = (key: PanelSectionKey) => ({
    open: openSection === key,
    onOpenChange: (open: boolean) => setOpenSection(open ? key : null),
  });
  const [newCategory, setNewCategory] = useState("");
  const [uploading, setUploading] = useState(false);
  const imagesInput = useRef<HTMLInputElement | null>(null);
  const videoInput = useRef<HTMLInputElement | null>(null);
  const patch = (next: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...next }));
    setDirty(true);
  };
  const addCategory = () => {
    const name = newCategory.trim();
    if (!name) return;
    const slug = slugify(name) || `cat-${Date.now()}`;
    app.saveCategory({
      slug,
      name: { ar: name, en: name },
      active: true,
      order: app.categories.length,
    });
    patch({ category: slug });
    setErrors((prev) => ({ ...prev, category: undefined }));
    setNewCategory("");
    setCategoryOpen(false);
    toast.success(t("common.done"));
  };
  const mainCategoryName =
    app.categories.find((category) => category.slug === form.category)?.name.ar || form.category;
  const discount: Discount | null = form.discountOn
    ? { type: form.discountType, value: num(form.discountValue) }
    : null;
  const prices = useMemo(() => computePanelPrices(form), [form]);
  const symbol = currencySymbol(app.settings.baseCurrency);
  const money = (value: number) => formatMoneyLabel(value, app.settings.baseCurrency);
  const validate = () => {
    const next = validatePanelForm(form, t);
    setErrors(next);
    return next;
  };
  const editingId = product && !duplicate ? product.id : undefined;
  const submit = async (status: ProductStatus) => {
    const next = validate();
    if (Object.keys(next).length > 0) {
      toast.error(t("editor.errorSummary"));
      return;
    }
    const nextProduct: Product = buildPanelProduct({
      editingId,
      product,
      mainCategoryName,
      form,
      prices,
      discount,
      status,
    });
    setSaving(true);
    try {
      await app.saveProduct(nextProduct);
      setDirty(false);
      toast.success(t("editor.savedToast"));
      onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
    } finally {
      setSaving(false);
    }
  };
  const close = () => {
    if (dirty) {
      setLeaveDialog(true);
      return;
    }
    onClose();
  };
  const uploadFiles = async (files: FileList | null) => {
    await uploadPanelMedia({
      files,
      images: form.images,
      videoUrl: form.videoUrl,
      uploadMedia: app.uploadMedia,
      patch,
      setUploading,
      t,
    });
  };
  return (
    <AdminSheet onClose={close} label={t("dock.title")}>
      <div
        dir={app.isRtl ? "rtl" : "ltr"}
        className="flex min-h-0 flex-1 flex-col overflow-hidden md:rounded-3xl md:border md:bg-card md:shadow-lift motion-safe:animate-[rise_280ms_ease-out_both]"
      >
        <header className="shrink-0 border-b bg-surface-muted/60 px-3.5 py-3 md:px-3 md:py-2">
          <div className="flex items-center gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Package className="size-3.5" aria-hidden />
            </span>
            <p className="min-w-0 flex-1 truncate text-sm font-black">{t("dock.title")}</p>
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
          {Object.keys(errors).length > 0 && (
            <p
              role="alert"
              className="mb-3 rounded-xl border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-bold text-danger"
            >
              {t("editor.errorSummary")}
            </p>
          )}
          <div className="grid gap-2.5">
            <ProductPanel_adminPart1 {...{ addCategory, app, categoryOpen, errors, form, newCategory, patch, sectionProps, setCategoryOpen, setErrors, setNewCategory, t }} />
            <ProductPanel_adminPart2 {...{ errors, form, imagesInput, money, patch, prices, sectionProps, setErrors, symbol, t, uploadFiles, uploading, videoInput }} />
            <ProductPanel_adminPart3 {...{ errors, form, money, patch, prices, sectionProps, setErrors, symbol, t }} />
          </div>
        </div>
        <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t bg-surface-muted/60 p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:flex-nowrap md:p-3">
          <Button
            variant="outline"
            onClick={close}
            disabled={saving}
            className="h-11 rounded-xl px-3 text-xs font-bold text-muted-foreground md:h-10 md:rounded-lg"
          >
            {t("common.cancel")}
          </Button>
          <Button
            variant="outline"
            onClick={() => void submit("draft")}
            disabled={saving || uploading}
            className="ms-auto h-11 rounded-xl px-3 text-xs font-bold md:h-10 md:rounded-lg"
          >
            {t("dock.saveDraft")}
          </Button>
          <Button
            onClick={() => void submit("active")}
            disabled={saving || uploading}
            className="h-11 rounded-xl px-4 text-xs font-extrabold shadow-md shadow-primary/20 md:h-10 md:rounded-lg"
          >
            <Check className="size-4" aria-hidden />
            {t("dock.publish")}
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
