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
import {
  type Availability,
  type Discount,
  type Product,
  type ProductStatus,
} from "@/lib/mock";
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

interface FormState {
  images: string[];
  videoUrl: string;
  name: string;
  description: string;
  category: string;
  hues: number[];
  price: string;
  wholesalePrice: string;
  halfWholesalePrice: string;
  halfMinQty: string;
  wholesaleMinQty: string;
  visibleToHalf: boolean;
  visibleToWholesale: boolean;
  discountOn: boolean;
  discountType: "amount" | "percent";
  discountValue: string;
  availability: Availability;
  status: ProductStatus;
  featured: boolean;
  isNew: boolean;
  sku: string;
  barcode: string;
  internalNote: string;
}

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

/** الرابط يُبنى آلياً: القسم أولاً (إن وُجد) ثم اسم المنتج، كل منهما مقطع مستقل. */
const autoSlug = (category: string, name: string) =>
  [category, name].map(slugify).filter(Boolean).join("/");

const num = (value: string) => (Number.isFinite(Number(value)) ? Number(value) : 0);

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
    sku: initial?.sku ?? "",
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

  const draftProduct = useMemo<Product>(() => {
    const discount: Discount | null = form.discountOn
      ? { type: form.discountType, value: num(form.discountValue) }
      : null;
    const categoryName =
      app.categories.find((category) => category.slug === form.category)?.name.ar || form.category;
    const slug = autoSlug(categoryName, form.name) || initial?.slug || "preview";
    return {
      id: initial?.id ?? "preview",
      images: form.images,
      videoUrl: form.videoUrl || undefined,
      stock: initial?.stock,
      slug,
      name: {
        ar: form.name || t("editor.namePlaceholder"),
        en: form.name || t("editor.namePlaceholder"),
      },
      description: { ar: form.description, en: form.description },
      details: { ar: form.description, en: form.description },
      category: form.category,
      priceUsd: num(form.price),
      wholesalePrice: num(form.wholesalePrice) > 0 ? num(form.wholesalePrice) : undefined,
      halfWholesalePrice:
        num(form.halfWholesalePrice) > 0 ? num(form.halfWholesalePrice) : undefined,
      halfWholesaleMinQty: num(form.halfMinQty) > 0 ? num(form.halfMinQty) : undefined,
      wholesaleMinQty: num(form.wholesaleMinQty) > 0 ? num(form.wholesaleMinQty) : undefined,
      visibleToHalf: form.visibleToHalf,
      visibleToWholesale: form.visibleToWholesale,
      discount,
      availability: form.availability,
      status: form.status,
      featured: form.featured,
      isNew: form.isNew,
      hues: form.hues.length > 0 ? form.hues : [150, 90],
      createdAt: initial?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }, [form, initial, t, app.categories]);

  const validate = () => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) next.name = t("checkout.requiredField");
    if (!form.category) next.category = t("checkout.requiredField");
    if (!form.barcode.trim()) next.barcode = t("checkout.requiredField");
    if (num(form.price) <= 0) next.price = t("checkout.requiredField");
    if (form.discountOn && num(form.discountValue) >= num(form.price))
      next.discountValue = t("editor.discountError");
    if (num(form.halfMinQty) > 0 && num(form.wholesaleMinQty) > 0 && num(form.wholesaleMinQty) <= num(form.halfMinQty))
      next.wholesaleMinQty = t("editor.rangeError");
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
      sku: form.sku || undefined,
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
          setForm({
            images: [],
            videoUrl: "",
            name: "",
            description: "",
            category: "",
            hues: [],
            price: "",
            wholesalePrice: "",
            halfWholesalePrice: "",
            halfMinQty: "",
            wholesaleMinQty: "",
            visibleToHalf: true,
            visibleToWholesale: true,
            discountOn: false,
            discountType: "percent",
            discountValue: "",
            availability: "available",
            status: "draft",
            featured: false,
            isNew: true,
            sku: "",
            barcode: "",
            internalNote: "",
          });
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
    const list = Array.from(files ?? []);
    if (list.length === 0) return;
    setUploading({ done: 0, total: list.length, failed: false });
    try {
      const created = await app.uploadMedia(list);
      const urls = created.map((item) => item.url);
      const videos = created.filter((item) => item.kind === "video").map((item) => item.url);
      patch({
        images: [...form.images, ...created.map((item) => item.url).filter((url) => !videos.includes(url))],
        videoUrl: videos[0] ?? form.videoUrl,
      });
      setUploading({ done: list.length, total: list.length, failed: false });
      if (urls.length > 0) toast.success(t("common.done"));
      window.setTimeout(() => setUploading(null), 600);
    } catch (error) {
      setUploading({ done: 0, total: list.length, failed: true });
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
      window.setTimeout(() => setUploading(null), 1200);
    }
  };

  const wrapSelection = (before: string, after: string) => {
    const el = document.getElementById("editor-description") as HTMLTextAreaElement | null;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const value = `${form.description.slice(0, start)}${before}${form.description.slice(start, end)}${after}${form.description.slice(end)}`;
    patch({ description: value });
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
      <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-3">
          {(Object.keys(errors).length > 0 || settled) && (
            <div
              ref={summaryRef}
              tabIndex={-1}
              role="alert"
              className={cn(
                "rounded-2xl border p-3 text-sm font-bold",
                Object.keys(errors).length > 0
                  ? "border-danger/30 bg-danger-soft text-danger"
                  : "border-success/30 bg-success-soft text-success",
              )}
            >
              {Object.keys(errors).length > 0 ? (
                <>
                  {t("editor.errorSummary")}
                  <ul className="mt-1 grid gap-0.5 text-xs font-normal">
                    {Object.entries(errors).map(([key, message]) => (
                      <li key={key}>
                        <a href={`#field-${key}`} className="underline underline-offset-2">
                          {message}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                t("editor.savedToast")
              )}
            </div>
          )}

          <section id="field-name" className="scroll-mt-24 rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.basic")}</h2>
            <div className="mt-3 grid gap-3">
              <Field
                label={t("editor.name")}
                htmlFor="product-name"
                required
                error={errors.name}
                hint={`${form.name.length}/80`}
              >
                <Input
                  id="product-name"
                  value={form.name}
                  maxLength={80}
                  onChange={(event) => {
                    patch({ name: event.target.value });
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  onBlur={() => {
                    if (!form.name.trim())
                      setErrors((prev) => ({ ...prev, name: t("checkout.requiredField") }));
                  }}
                  placeholder={t("editor.namePlaceholder")}
                  className="h-11"
                />
              </Field>

              <div className="grid gap-1.5">
                <span className="text-sm font-bold">{t("editor.description")}</span>
                <div className="flex flex-wrap gap-1">
                  {[
                    { key: "bold", Icon: Bold, label: t("editor.bold"), before: "**", after: "**" },
                    {
                      key: "list",
                      Icon: List,
                      label: t("editor.bulletList"),
                      before: "- ",
                      after: "",
                    },
                    {
                      key: "link",
                      Icon: Link2,
                      label: t("editor.link"),
                      before: "[",
                      after: "](https://)",
                    },
                  ].map(({ key, Icon, label, before, after }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => wrapSelection(before, after)}
                      aria-label={label}
                      title={label}
                      className="grid size-9 place-items-center rounded-lg border bg-surface hover:bg-muted"
                    >
                      <Icon className="size-4" aria-hidden />
                    </button>
                  ))}
                  <span className="ltr-iso ms-auto self-center text-[11px] text-muted-foreground">
                    {form.description.length}/500
                  </span>
                </div>
                <Textarea
                  id="editor-description"
                  value={form.description}
                  maxLength={500}
                  onChange={(event) => patch({ description: event.target.value })}
                  rows={4}
                  placeholder={t("editor.descriptionPlaceholder")}
                />
              </div>

              <div id="field-category" className="grid gap-1.5 scroll-mt-24">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">
                    {t("editor.category")} <span className="text-danger">*</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setCategoryDialog(true)}
                    className="inline-flex min-h-8 items-center gap-1 text-xs font-bold text-primary"
                  >
                    <Plus className="size-3.5" aria-hidden />
                    {t("editor.createCategory")}
                  </button>
                </div>
                <Select
                  value={form.category || undefined}
                  onValueChange={(value) => {
                    patch({ category: value });
                    setErrors((prev) => ({ ...prev, category: undefined }));
                  }}
                >
                  <SelectTrigger className="h-11" aria-label={t("editor.category")}>
                    <SelectValue placeholder={t("common.all")} />
                  </SelectTrigger>
                  <SelectContent>
                    {app.categories.map((category) => (
                      <SelectItem key={category.slug} value={category.slug}>
                        {category.name[app.lang]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.category && (
                  <p role="alert" className="text-xs font-bold text-danger">
                    {errors.category}
                  </p>
                )}
              </div>

              <div id="field-barcode" className="scroll-mt-24">
                <Field
                  label={t("editor.barcode")}
                  htmlFor="product-barcode"
                  required
                  error={errors.barcode}
                  hint={t("editor.barcodeHint")}
                >
                  <Input
                    id="product-barcode"
                    value={form.barcode}
                    inputMode="numeric"
                    onChange={(event) => {
                      patch({ barcode: event.target.value });
                      if (errors.barcode) setErrors((prev) => ({ ...prev, barcode: undefined }));
                    }}
                    onBlur={() => {
                      if (!form.barcode.trim())
                        setErrors((prev) => ({
                          ...prev,
                          barcode: t("checkout.requiredField"),
                        }));
                    }}
                    className="ltr-iso h-11"
                    placeholder="6130000000000"
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.media")}</h2>
            <div className="mt-3 grid gap-3">
              <input
                ref={imagesInput}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                className="sr-only"
                onChange={(event) => {
                  void uploadFiles(event.target.files);
                  event.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => imagesInput.current?.click()}
                disabled={uploading !== null}
                className="grid justify-items-center gap-1.5 rounded-2xl border border-dashed bg-surface-muted/50 px-4 py-7 text-center transition hover:bg-surface-muted disabled:opacity-60"
              >
                <ImagePlus className="size-7 text-muted-foreground" aria-hidden />
                <span className="text-sm font-bold">{t("editor.dropzone")}</span>
                <span className="text-xs text-muted-foreground">{t("editor.mediaHint")}</span>
                <span className="mt-1 inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground">
                  <Upload className="size-3.5" aria-hidden />
                  {t("editor.chooseFiles")}
                </span>
              </button>

              {uploading && (
                <div aria-live="polite" className="grid gap-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{t("editor.uploading")}</span>
                    <span className="ltr-iso">
                      {uploading.done}/{uploading.total}
                    </span>
                  </div>
                  <Progress value={(uploading.done / uploading.total) * 100} className="h-2" />
                </div>
              )}

              {form.images.length > 0 && (
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {form.images.map((url, index) => (
                    <li
                      key={`${url}-${index}`}
                      className="relative overflow-hidden rounded-xl border"
                    >
                      <img
                        src={mediaUrl(url)}
                        alt={t("editor.mainImage")}
                        loading="lazy"
                        className="aspect-square w-full object-cover"
                      />
                      {index === 0 && (
                        <span className="absolute inset-x-1 top-1 rounded bg-ink px-1 py-0.5 text-center text-[9px] font-black text-ink-foreground">
                          {t("editor.mainImage")}
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/55 p-1">
                        <button
                          type="button"
                          aria-label={t("editor.moveStart")}
                          disabled={index === 0}
                          onClick={() => {
                            const next = [...form.images];
                            const [item] = next.splice(index, 1);
                            if (item !== undefined) next.unshift(item);
                            patch({ images: next });
                          }}
                          className="grid size-6 place-items-center rounded bg-white/20 text-white disabled:opacity-30"
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          aria-label={t("editor.makeMain")}
                          onClick={() => {
                            const next = [...form.images];
                            const [item] = next.splice(index, 1);
                            if (item !== undefined) next.unshift(item);
                            patch({ images: next });
                          }}
                          className="grid size-6 place-items-center rounded bg-white/20 text-white"
                        >
                          <Star className="size-3" aria-hidden />
                        </button>
                        <button
                          type="button"
                          aria-label={t("editor.removeImage")}
                          onClick={() =>
                            patch({ images: form.images.filter((_, i) => i !== index) })
                          }
                          className="grid size-6 place-items-center rounded bg-white/20 text-white"
                        >
                          <X className="size-3" aria-hidden />
                        </button>
                        <button
                          type="button"
                          aria-label={t("editor.moveEnd")}
                          disabled={index === form.images.length - 1}
                          onClick={() => {
                            const next = [...form.images];
                            const [item] = next.splice(index, 1);
                            if (item !== undefined) next.push(item);
                            patch({ images: next });
                          }}
                          className="grid size-6 place-items-center rounded bg-white/20 text-white disabled:opacity-30"
                        >
                          ›
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="grid gap-1">
                <Progress
                  value={
                    app.mediaQuota.totalBytes > 0
                      ? (app.mediaQuota.usedBytes / app.mediaQuota.totalBytes) * 100
                      : 0
                  }
                  className="h-1.5"
                />
                <p className="text-[11px] text-muted-foreground">
                  {t("editor.quota")}:{" "}
                  <span className="ltr-iso">
                    {(app.mediaQuota.usedBytes / (1024 * 1024 * 1024)).toFixed(2)} GB
                  </span>{" "}
                  /{" "}
                  <span className="ltr-iso">
                    {(app.mediaQuota.totalBytes / (1024 * 1024 * 1024)).toFixed(0)} GB
                  </span>
                </p>
              </div>

              <input
                ref={videoInput}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="sr-only"
                onChange={(event) => {
                  void uploadFiles(event.target.files);
                  event.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => videoInput.current?.click()}
                disabled={uploading !== null}
                className="grid justify-items-center gap-1.5 rounded-2xl border border-dashed bg-surface-muted/50 px-4 py-7 text-center transition hover:bg-surface-muted disabled:opacity-60"
              >
                <Upload className="size-7 text-muted-foreground" aria-hidden />
                <span className="text-sm font-bold">{t("editor.uploadVideo")}</span>
                <span className="text-xs text-muted-foreground">{t("editor.videoHint")}</span>
              </button>

              {form.videoUrl && (
                <div className="grid gap-1">
                  <video
                    src={mediaUrl(form.videoUrl)}
                    controls
                    className="w-full rounded-xl border bg-black"
                  />
                  <button
                    type="button"
                    onClick={() => patch({ videoUrl: "" })}
                    className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-danger/30 text-xs font-bold text-danger"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    {t("common.delete")}
                  </button>
                </div>
              )}
            </div>
          </section>

          <section id="field-price" className="scroll-mt-24 rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.pricing")}</h2>
            <div className="mt-3 grid gap-3">
              <Field
                label={`${t("editor.basePrice")} (${app.settings.baseCurrency})`}
                htmlFor="product-price"
                required
                error={errors.price}
                hint={t("editor.basePriceHint")}
              >
                <Input
                  id="product-price"
                  value={form.price}
                  onChange={(event) => {
                    patch({ price: event.target.value.replace(/[^\d.]/g, "") });
                    setErrors((prev) => ({ ...prev, price: undefined }));
                  }}
                  onBlur={() => {
                    if (num(form.price) <= 0)
                      setErrors((prev) => ({ ...prev, price: t("checkout.requiredField") }));
                  }}
                  inputMode="decimal"
                  className="ltr-iso h-11"
                  placeholder="0.00"
                />
                <p className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                  {app.settings.enabledCurrencies.map((currency) => (
                    <span key={currency} className="rounded-full bg-surface-muted px-2 py-0.5">
                      {t("editor.equivalent")}:{" "}
                      <span className="ltr-iso">
                        {formatAmount(convert(num(form.price), currency), currency)} {currency}
                      </span>
                    </span>
                  ))}
                </p>
                <p className="mt-1 text-[10px] text-muted-foreground">{t("editor.rateHint")}</p>
              </Field>

              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("editor.discountToggle")}
                <Switch
                  checked={form.discountOn}
                  onCheckedChange={(checked) => patch({ discountOn: checked })}
                />
              </label>

              {form.discountOn && (
                <div className="grid gap-2 rounded-2xl bg-surface-muted p-3">
                  <div className="flex gap-1 rounded-xl border bg-surface p-0.5" role="group">
                    {(["amount", "percent"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => patch({ discountType: type })}
                        aria-pressed={form.discountType === type}
                        className={cn(
                          "min-h-9 flex-1 rounded-lg text-xs font-bold",
                          form.discountType === type
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {type === "amount" ? t("editor.amount") : t("editor.percentage")}
                      </button>
                    ))}
                  </div>
                  <Field
                    label={t("editor.discountValue")}
                    htmlFor="product-discount"
                    error={errors.discountValue}
                  >
                    <Input
                      id="product-discount"
                      value={form.discountValue}
                      onChange={(event) => {
                        patch({ discountValue: event.target.value.replace(/[^\d.]/g, "") });
                        setErrors((prev) => ({ ...prev, discountValue: undefined }));
                      }}
                      onBlur={() => {
                        if (form.discountOn && num(form.discountValue) >= num(form.price)) {
                          setErrors((prev) => ({
                            ...prev,
                            discountValue: t("editor.discountError"),
                          }));
                        }
                      }}
                      inputMode="decimal"
                      className="ltr-iso h-11"
                    />
                  </Field>
                  <DiscountPreview
                    priceUsd={num(form.price)}
                    discount={
                      form.discountOn
                        ? { type: form.discountType, value: num(form.discountValue) }
                        : null
                    }
                  />
                  <p className="text-[11px] text-muted-foreground">{t("editor.discountHint")}</p>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.wholesale")}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t("editor.wholesaleHint")}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field
                label={`${t("editor.halfWholesalePrice")} (${app.settings.baseCurrency})`}
                htmlFor="product-half-wholesale"
              >
                <Input
                  id="product-half-wholesale"
                  value={form.halfWholesalePrice}
                  onChange={(event) =>
                    patch({ halfWholesalePrice: event.target.value.replace(/[^\d.]/g, "") })
                  }
                  inputMode="decimal"
                  className="ltr-iso h-11"
                  placeholder="0.00"
                />
              </Field>
              <Field
                label={`${t("editor.wholesalePrice")} (${app.settings.baseCurrency})`}
                htmlFor="product-wholesale"
              >
                <Input
                  id="product-wholesale"
                  value={form.wholesalePrice}
                  onChange={(event) =>
                    patch({ wholesalePrice: event.target.value.replace(/[^\d.]/g, "") })
                  }
                  inputMode="decimal"
                  className="ltr-iso h-11"
                  placeholder="0.00"
                />
              </Field>
              <Field
                label={t("editor.halfMinQty")}
                htmlFor="product-half-min-qty"
                hint={t("editor.halfMinQtyHint")}
              >
                <Input
                  id="product-half-min-qty"
                  value={form.halfMinQty}
                  onChange={(event) =>
                    patch({ halfMinQty: event.target.value.replace(/[^\d]/g, "") })
                  }
                  inputMode="numeric"
                  className="ltr-iso h-11"
                  placeholder="4"
                />
              </Field>
              <Field
                label={t("editor.wholesaleMinQty")}
                htmlFor="product-wholesale-min-qty"
                error={errors.wholesaleMinQty}
                hint={t("editor.wholesaleMinQtyHint")}
              >
                <Input
                  id="product-wholesale-min-qty"
                  value={form.wholesaleMinQty}
                  onChange={(event) => {
                    patch({ wholesaleMinQty: event.target.value.replace(/[^\d]/g, "") });
                    if (errors.wholesaleMinQty)
                      setErrors((prev) => ({ ...prev, wholesaleMinQty: undefined }));
                  }}
                  inputMode="numeric"
                  className="ltr-iso h-11"
                  placeholder="9"
                />
              </Field>
            </div>
            {(
              num(form.halfMinQty) > 0 || num(form.wholesaleMinQty) > 0 ||
              num(form.halfWholesalePrice) > 0 || num(form.wholesalePrice) > 0
            ) && (
              <div className="mt-3 grid gap-1 rounded-xl bg-surface-muted px-3 py-2 text-[11px] font-bold text-muted-foreground">
                {(num(form.halfMinQty) || 1) > 1 && (
                  <span>{t("editor.rangeRetail", { to: (num(form.halfMinQty) || 1) - 1 })}</span>
                )}
                <span>
                  {t("editor.rangeHalf", {
                    from: num(form.halfMinQty) || 1,
                    to: (num(form.wholesaleMinQty) || 10) - 1,
                  })}
                </span>
                <span>{t("editor.rangeWholesale", { from: num(form.wholesaleMinQty) || 10 })}</span>
                <span className="font-normal">{t("editor.rangeHint")}</span>
              </div>
            )}
            <div className="mt-3 grid gap-2">
              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("editor.showToHalf")}
                <Switch
                  checked={form.visibleToHalf}
                  onCheckedChange={(checked) => patch({ visibleToHalf: checked })}
                />
              </label>
              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("editor.showToWholesale")}
                <Switch
                  checked={form.visibleToWholesale}
                  onCheckedChange={(checked) => patch({ visibleToWholesale: checked })}
                />
              </label>
              <p className="px-1 text-[11px] text-muted-foreground">{t("editor.showTiersHint")}</p>
            </div>
          </section>

          <section className="rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.availability")}</h2>
            <p className="text-xs text-muted-foreground">{t("editor.availabilityHint")}</p>
            <RadioGroup
              value={form.availability}
              onValueChange={(value) => patch({ availability: value as Availability })}
              dir="rtl"
              className="mt-3 grid gap-2"
            >
              {(
                [
                  { value: "available", Icon: Check, body: t("editor.availAvailableBody") },
                  { value: "limited", Icon: CornerDownLeft, body: t("editor.availLimitedBody") },
                  { value: "soldout", Icon: X, body: t("editor.availSoldoutBody") },
                ] as const
              ).map(({ value, Icon, body }) => (
                <label
                  key={value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition",
                    form.availability === value
                      ? "border-primary bg-accent/30"
                      : "bg-surface hover:bg-muted",
                  )}
                >
                  <RadioGroupItem
                    value={value}
                    className="mt-1"
                    aria-label={t(`status.${value}`)}
                  />
                  <span className="grid min-w-0 gap-0.5">
                    <span className="flex items-center gap-1.5 text-sm font-bold">
                      <Icon className="size-4" aria-hidden />
                      {t(`status.${value}`)}
                    </span>
                    <span className="text-xs text-muted-foreground">{body}</span>
                  </span>
                  <span className="ms-auto self-center">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold",
                        value === "available"
                          ? "bg-success-soft text-success"
                          : value === "limited"
                            ? "bg-warning-soft text-warning"
                            : "bg-muted text-muted-foreground",
                      )}
                    >
                      {t(`status.${value}`)}
                    </span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          </section>

          <section className="rounded-3xl border bg-card p-4">
            <h2 className="font-black">{t("editor.visibility")}</h2>
            <div className="mt-2 grid gap-2">
              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("editor.featured")}
                <Switch
                  checked={form.featured}
                  onCheckedChange={(checked) => patch({ featured: checked })}
                />
              </label>
              <p className="px-1 text-[11px] text-muted-foreground">{t("editor.featuredHint")}</p>
              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("editor.newArrival")}
                <Switch
                  checked={form.isNew}
                  onCheckedChange={(checked) => patch({ isNew: checked })}
                />
              </label>
              <p className="px-1 text-[11px] text-muted-foreground">{t("editor.newArrivalHint")}</p>
            </div>
          </section>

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

      <div className="fixed inset-x-0 bottom-[52px] z-30 flex items-center gap-2 border-t bg-background/95 px-3 py-2 backdrop-blur lg:hidden">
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
          if (initial) app.deleteProduct(initial.id);
          setDirty(false);
          toast.success(t("common.done"));
          void navigate({ to: "/admin/products" });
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

    </AdminShell>
  );
}
