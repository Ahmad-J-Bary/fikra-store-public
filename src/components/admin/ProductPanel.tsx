import {
  Barcode,
  Check,
  ChevronDown,
  ImagePlus,
  Info,
  Package,
  Sparkles,
  Tags,
  Trash2,
  Truck,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { mediaUrl } from "@/lib/api";
import { convert, formatAmount } from "@/lib/format";
import type { Availability, Discount, Product, ProductStatus } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { ConfirmDialog, Field } from "@/components/kit";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  visibleToHalf: boolean;
  visibleToWholesale: boolean;
  discountOn: boolean;
  discountType: "amount" | "percent";
  discountValue: string;
  availability: Availability;
  featured: boolean;
  isNew: boolean;
  sku: string;
  barcode: string;
}

const emptyForm = (): FormState => ({
  images: [],
  videoUrl: "",
  name: "",
  description: "",
  category: "",
  price: "",
  halfWholesalePrice: "",
  wholesalePrice: "",
  halfMinQty: "",
  wholesaleMinQty: "",
  visibleToHalf: true,
  visibleToWholesale: true,
  discountOn: false,
  discountType: "percent",
  discountValue: "",
  availability: "available",
  featured: false,
  isNew: true,
  sku: "",
  barcode: "",
});

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

const num = (value: string) => (Number.isFinite(Number(value)) ? Number(value) : 0);

/* ---------------- small pieces ---------------- */

function Section({
  icon,
  title,
  badge,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  badge?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border bg-surface p-3.5">
      <div className="flex items-center gap-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
          {icon}
        </span>
        <h3 className="text-xs font-black uppercase tracking-wide text-muted-foreground">
          {title}
        </h3>
        {badge && (
          <span className="ms-auto rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
            {badge}
          </span>
        )}
      </div>
      <div className="mt-3 grid gap-3">{children}</div>
    </section>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      className={cn(
        "flex items-center gap-3 rounded-xl border px-3 py-2.5 transition",
        checked ? "border-primary/40 bg-accent/40" : "bg-surface hover:bg-muted/60",
      )}
    >
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-sm font-bold">{label}</span>
        {hint && <span className="text-[11px] leading-snug text-muted-foreground">{hint}</span>}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </label>
  );
}

/* ---------------- panel ---------------- */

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
      visibleToHalf: product.visibleToHalf ?? true,
      visibleToWholesale: product.visibleToWholesale ?? true,
      discountOn: Boolean(product.discount),
      discountType: product.discount?.type ?? "percent",
      discountValue: product.discount ? String(product.discount.value) : "",
      availability: product.availability ?? "available",
      featured: product.featured ?? false,
      isNew: product.isNew ?? true,
      sku: product.sku ?? "",
      barcode: product.barcode ?? "",
    };
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string | undefined>>>({});
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [leaveDialog, setLeaveDialog] = useState(false);
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [uploading, setUploading] = useState(false);
  const imagesInput = useRef<HTMLInputElement | null>(null);
  const videoInput = useRef<HTMLInputElement | null>(null);

  const patch = (next: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...next }));
    setDirty(true);
  };

  const mainCategoryName =
    app.categories.find((category) => category.slug === form.category)?.name.ar || form.category;

  const discount: Discount | null = form.discountOn
    ? { type: form.discountType, value: num(form.discountValue) }
    : null;

  const preview = useMemo(() => {
    const price = num(form.price);
    const value = num(form.discountValue);
    const type = form.discountType;
    const finalPrice =
      !form.discountOn || value <= 0
        ? price
        : type === "percent"
          ? price - (price * value) / 100
          : price - value;
    return { price, final: Math.max(0, finalPrice) };
  }, [form.price, form.discountOn, form.discountType, form.discountValue]);

  const validate = () => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) next.name = t("checkout.requiredField");
    if (!form.category) next.category = t("checkout.requiredField");
    if (!form.barcode.trim()) next.barcode = t("checkout.requiredField");
    if (num(form.price) <= 0) next.price = t("checkout.requiredField");
    if (form.discountOn && num(form.discountValue) >= num(form.price))
      next.discountValue = t("editor.discountError");
    if (
      num(form.halfMinQty) > 0 &&
      num(form.wholesaleMinQty) > 0 &&
      num(form.wholesaleMinQty) <= num(form.halfMinQty)
    )
      next.wholesaleMinQty = t("editor.rangeError");
    setErrors(next);
    return next;
  };

  const halfFrom = num(form.halfMinQty) || 1;
  const wholesaleFrom = num(form.wholesaleMinQty) || 10;

  const editingId = product && !duplicate ? product.id : undefined;

  const submit = async (status: ProductStatus) => {
    const next = validate();
    if (Object.keys(next).length > 0) {
      toast.error(t("editor.errorSummary"));
      return;
    }
    const nextProduct: Product = {
      id: editingId ?? `p-${Date.now().toString(36)}`,
      slug:
        editingId && product?.slug
          ? product.slug
          : [mainCategoryName, form.name].map(slugify).filter(Boolean).join("/") || "product",
      name: { ar: form.name, en: form.name },
      description: { ar: form.description, en: form.description },
      details: { ar: form.description, en: form.description },
      category: form.category,
      priceUsd: num(form.price),
      halfWholesalePrice:
        num(form.halfWholesalePrice) > 0 ? num(form.halfWholesalePrice) : undefined,
      wholesalePrice: num(form.wholesalePrice) > 0 ? num(form.wholesalePrice) : undefined,
      halfWholesaleMinQty: num(form.halfMinQty) > 0 ? num(form.halfMinQty) : undefined,
      wholesaleMinQty: num(form.wholesaleMinQty) > 0 ? num(form.wholesaleMinQty) : undefined,
      visibleToHalf: form.visibleToHalf,
      visibleToWholesale: form.visibleToWholesale,
      discount,
      availability: form.availability,
      status,
      featured: form.featured,
      isNew: form.isNew,
      hues: [150, 90],
      images: form.images,
      videoUrl: form.videoUrl || undefined,
      sku: form.sku || undefined,
      barcode: form.barcode || undefined,
      createdAt: editingId && product?.createdAt ? product.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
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

  /** Send the chosen files to the API, then keep the returned media URLs. */
  const uploadFiles = async (files: FileList | null) => {
    const list = Array.from(files ?? []);
    if (list.length === 0) return;
    setUploading(true);
    try {
      const created = await app.uploadMedia(list);
      const videos = created.filter((item) => item.kind === "video").map((item) => item.url);
      const images = created.filter((item) => item.kind !== "video").map((item) => item.url);
      patch({
        images: [...form.images, ...images],
        videoUrl: videos[0] ?? form.videoUrl,
      });
      toast.success(t("common.done"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
    } finally {
      setUploading(false);
    }
  };

  return (
    <aside
      dir={app.isRtl ? "rtl" : "ltr"}
      className="order-1 flex w-full shrink-0 flex-col md:w-[25rem]"
    >
      <div className="flex min-h-0 max-h-[70vh] flex-col overflow-hidden rounded-3xl border bg-card shadow-lift md:max-h-none md:flex-1 motion-safe:animate-[rise_280ms_ease-out_both]">
        <header className="flex shrink-0 items-center gap-2 border-b px-3 py-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Package className="size-4" aria-hidden />
          </span>
          <p className="truncate text-sm font-black">{t("dock.title")}</p>
          <button
            type="button"
            onClick={close}
            aria-label={t("dock.close")}
            title={t("dock.close")}
            className="ms-auto grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <div className="grid gap-3">
            {Object.keys(errors).length > 0 && (
              <p
                role="alert"
                className="rounded-xl border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-bold text-danger"
              >
                {t("editor.errorSummary")}
              </p>
            )}

            {/* details */}
            <Section icon={<Info className="size-4" aria-hidden />} title={t("dock.basics")}>
              <Field
                label={t("editor.name")}
                htmlFor="panel-name"
                required
                error={errors.name}
                hint={`${form.name.length}/80`}
              >
                <Input
                  id="panel-name"
                  value={form.name}
                  maxLength={80}
                  onChange={(event) => {
                    patch({ name: event.target.value });
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  placeholder={t("editor.namePlaceholder")}
                  className="h-11"
                />
              </Field>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-bold">
                      {t("editor.category")} <span className="text-danger">*</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCategoryDialog(true)}
                      className="text-[11px] font-bold text-primary hover:underline"
                    >
                      + {t("editor.createCategory")}
                    </button>
                  </div>
                  <Select
                    value={form.category || undefined}
                    onValueChange={(value) => {
                      patch({ category: value });
                      setErrors((prev) => ({ ...prev, category: undefined }));
                    }}
                  >
                    <SelectTrigger
                      className={cn("h-11", errors.category && "border-danger")}
                      aria-label={t("editor.category")}
                    >
                      <SelectValue placeholder={t("dock.noCategory")} />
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
                    <p role="alert" className="text-[11px] font-bold text-danger">
                      {errors.category}
                    </p>
                  )}
                </div>

                <Field
                  label={t("editor.barcode")}
                  htmlFor="panel-barcode"
                  required
                  error={errors.barcode}
                >
                  <Input
                    id="panel-barcode"
                    value={form.barcode}
                    inputMode="numeric"
                    onChange={(event) => {
                      patch({ barcode: event.target.value });
                      if (errors.barcode) setErrors((prev) => ({ ...prev, barcode: undefined }));
                    }}
                    className="ltr-iso h-11"
                    placeholder="6130000000000"
                  />
                </Field>
              </div>

              <div className="grid gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{t("editor.description")}</span>
                  <span className="ltr-iso text-[10px] text-muted-foreground">
                    {form.description.length}/500
                  </span>
                </div>
                <Textarea
                  value={form.description}
                  maxLength={500}
                  rows={3}
                  onChange={(event) => patch({ description: event.target.value })}
                  placeholder={t("editor.descriptionPlaceholder")}
                />
              </div>
            </Section>

            {/* media */}
            <Section
              icon={<ImagePlus className="size-4" aria-hidden />}
              title={t("editor.media")}
              badge={form.images.length > 0 ? String(form.images.length) : undefined}
            >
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
                disabled={uploading}
                className="group flex items-center gap-3 rounded-2xl border border-dashed bg-surface-muted/60 p-3 text-start transition hover:border-primary/50 hover:bg-accent/30 disabled:opacity-60"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <Upload className="size-4" aria-hidden />
                </span>
                <span className="grid min-w-0 gap-0.5">
                  <span className="text-sm font-bold">
                    {uploading ? t("editor.uploading") : t("editor.chooseFiles")}
                  </span>
                  <span className="text-[11px] leading-snug text-muted-foreground">
                    {t("dock.mediaBody")}
                  </span>
                </span>
              </button>

              {form.images.length === 0 ? (
                <p className="rounded-xl bg-surface-muted px-3 py-2 text-center text-[11px] text-muted-foreground">
                  {t("dock.noImages")}
                </p>
              ) : (
                <ul className="grid grid-cols-3 gap-2">
                  {form.images.map((url, index) => (
                    <li
                      key={`${url}-${index}`}
                      className="group relative overflow-hidden rounded-xl border"
                    >
                      <img
                        src={mediaUrl(url)}
                        alt=""
                        loading="lazy"
                        className="aspect-square w-full object-cover"
                      />
                      {index === 0 && (
                        <span className="absolute start-1 top-1 rounded bg-ink px-1 py-0.5 text-[8px] font-black text-ink-foreground">
                          {t("editor.mainImage")}
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label={t("editor.removeImage")}
                        onClick={() => patch({ images: form.images.filter((_, i) => i !== index) })}
                        className="absolute end-1 top-1 grid size-6 place-items-center rounded-lg bg-danger text-on-danger opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        <X className="size-3" aria-hidden />
                      </button>
                      {index > 0 && (
                        <button
                          type="button"
                          aria-label={t("editor.makeMain")}
                          onClick={() => {
                            const next = [...form.images];
                            const [item] = next.splice(index, 1);
                            if (item !== undefined) next.unshift(item);
                            patch({ images: next });
                          }}
                          className="absolute inset-x-1 bottom-1 rounded bg-black/60 py-0.5 text-[9px] font-bold text-white opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"
                        >
                          {t("editor.makeMain")}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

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
              {form.videoUrl ? (
                <div className="flex items-center gap-2 rounded-xl border bg-surface-muted px-3 py-2">
                  <span className="truncate text-[11px] font-bold text-muted-foreground">
                    {t("editor.uploadVideo")}
                  </span>
                  <button
                    type="button"
                    onClick={() => patch({ videoUrl: "" })}
                    className="ms-auto inline-flex items-center gap-1 text-[11px] font-bold text-danger"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    {t("common.delete")}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => videoInput.current?.click()}
                  disabled={uploading}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border bg-surface px-3 text-xs font-bold text-muted-foreground hover:bg-muted disabled:opacity-60"
                >
                  <Upload className="size-3.5" aria-hidden />
                  {t("editor.uploadVideo")}
                </button>
              )}
            </Section>

            {/* pricing */}
            <Section
              icon={<Wallet className="size-4" aria-hidden />}
              title={t("dock.pricing")}
              badge={app.settings.baseCurrency}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label={t("editor.basePrice")}
                  htmlFor="panel-price"
                  required
                  error={errors.price}
                >
                  <Input
                    id="panel-price"
                    value={form.price}
                    inputMode="decimal"
                    onChange={(event) => {
                      patch({ price: event.target.value.replace(/[^\d.]/g, "") });
                      setErrors((prev) => ({ ...prev, price: undefined }));
                    }}
                    className="ltr-iso h-11 text-base font-black"
                    placeholder="0.00"
                  />
                </Field>
                <div className="grid content-end gap-1 pb-1">
                  <span className="text-[11px] font-bold text-muted-foreground">
                    {t("editor.resultFinal")}
                  </span>
                  <span className="ltr-iso text-base font-black text-primary">
                    {formatAmount(preview.final, app.settings.baseCurrency)}{" "}
                    {app.settings.baseCurrency}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border bg-surface-muted/60 p-2.5">
                <label className="flex items-center justify-between gap-3 text-sm font-bold">
                  {t("editor.discountToggle")}
                  <Switch
                    checked={form.discountOn}
                    onCheckedChange={(checked) => patch({ discountOn: checked })}
                  />
                </label>
                {form.discountOn && (
                  <div className="mt-2.5 grid gap-2">
                    <div className="flex gap-1 rounded-lg border bg-surface p-0.5" role="group">
                      {(["amount", "percent"] as const).map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => patch({ discountType: type })}
                          aria-pressed={form.discountType === type}
                          className={cn(
                            "min-h-8 flex-1 rounded-md text-[11px] font-bold transition",
                            form.discountType === type
                              ? "bg-primary text-primary-foreground shadow-card"
                              : "text-muted-foreground hover:bg-muted",
                          )}
                        >
                          {type === "amount" ? t("editor.amount") : t("editor.percentage")}
                        </button>
                      ))}
                    </div>
                    <Input
                      value={form.discountValue}
                      inputMode="decimal"
                      aria-label={t("editor.discountValue")}
                      onChange={(event) => {
                        patch({ discountValue: event.target.value.replace(/[^\d.]/g, "") });
                        setErrors((prev) => ({ ...prev, discountValue: undefined }));
                      }}
                      className={cn(
                        "ltr-iso h-10 bg-surface",
                        errors.discountValue && "border-danger",
                      )}
                      placeholder={t("editor.discountValue")}
                    />
                    {errors.discountValue && (
                      <p role="alert" className="text-[11px] font-bold text-danger">
                        {errors.discountValue}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <p className="flex flex-wrap gap-1.5 text-[10px] text-muted-foreground">
                {app.settings.enabledCurrencies.map((currency) => (
                  <span key={currency} className="rounded-full bg-surface-muted px-2 py-0.5">
                    <span className="ltr-iso">
                      {formatAmount(convert(num(form.price), currency), currency)} {currency}
                    </span>
                  </span>
                ))}
              </p>
            </Section>

            {/* tier prices */}
            <Section
              icon={<Tags className="size-4" aria-hidden />}
              title={t("dock.wholesale")}
              badge={app.settings.baseCurrency}
            >
              <p className="text-[11px] leading-snug text-muted-foreground">
                {t("dock.wholesaleBody")}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("editor.halfWholesalePrice")} htmlFor="panel-half-price">
                  <Input
                    id="panel-half-price"
                    value={form.halfWholesalePrice}
                    inputMode="decimal"
                    onChange={(event) =>
                      patch({ halfWholesalePrice: event.target.value.replace(/[^\d.]/g, "") })
                    }
                    className="ltr-iso h-11"
                    placeholder="0.00"
                  />
                </Field>
                <Field label={t("editor.wholesalePrice")} htmlFor="panel-wholesale-price">
                  <Input
                    id="panel-wholesale-price"
                    value={form.wholesalePrice}
                    inputMode="decimal"
                    onChange={(event) =>
                      patch({ wholesalePrice: event.target.value.replace(/[^\d.]/g, "") })
                    }
                    className="ltr-iso h-11"
                    placeholder="0.00"
                  />
                </Field>
                <Field
                  label={t("editor.halfMinQty")}
                  htmlFor="panel-half-min-qty"
                  hint={t("editor.halfMinQtyHint")}
                >
                  <Input
                    id="panel-half-min-qty"
                    value={form.halfMinQty}
                    inputMode="numeric"
                    onChange={(event) =>
                      patch({ halfMinQty: event.target.value.replace(/[^\d]/g, "") })
                    }
                    className="ltr-iso h-11"
                    placeholder="4"
                  />
                </Field>
                <Field
                  label={t("editor.wholesaleMinQty")}
                  htmlFor="panel-wholesale-min-qty"
                  error={errors.wholesaleMinQty}
                  hint={t("editor.wholesaleMinQtyHint")}
                >
                  <Input
                    id="panel-wholesale-min-qty"
                    value={form.wholesaleMinQty}
                    inputMode="numeric"
                    onChange={(event) => {
                      patch({ wholesaleMinQty: event.target.value.replace(/[^\d]/g, "") });
                      if (errors.wholesaleMinQty)
                        setErrors((prev) => ({ ...prev, wholesaleMinQty: undefined }));
                    }}
                    className="ltr-iso h-11"
                    placeholder="9"
                  />
                </Field>
              </div>

              <div className="grid gap-1 rounded-xl bg-surface-muted px-3 py-2 text-[11px] font-bold text-muted-foreground">
                {halfFrom > 1 && <span>{t("editor.rangeRetail", { to: halfFrom - 1 })}</span>}
                <span>{t("editor.rangeHalf", { from: halfFrom, to: wholesaleFrom - 1 })}</span>
                <span>{t("editor.rangeWholesale", { from: wholesaleFrom })}</span>
                <span className="font-normal">{t("editor.rangeHint")}</span>
              </div>

              <ToggleRow
                label={t("editor.showToHalf")}
                checked={form.visibleToHalf}
                onChange={(checked) => patch({ visibleToHalf: checked })}
              />
              <ToggleRow
                label={t("editor.showToWholesale")}
                checked={form.visibleToWholesale}
                onChange={(checked) => patch({ visibleToWholesale: checked })}
              />
              <p className="px-1 text-[10px] text-muted-foreground">{t("editor.showTiersHint")}</p>
            </Section>

            {/* availability */}
            <Section icon={<Truck className="size-4" aria-hidden />} title={t("dock.availability")}>
              <div className="grid grid-cols-3 gap-1.5" role="group">
                {(
                  [
                    { value: "available", label: t("status.available"), Icon: Check },
                    { value: "limited", label: t("status.limited"), Icon: Sparkles },
                    { value: "soldout", label: t("status.soldout"), Icon: X },
                  ] as const
                ).map(({ value, label, Icon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => patch({ availability: value })}
                    aria-pressed={form.availability === value}
                    className={cn(
                      "grid justify-items-center gap-1 rounded-xl border px-1 py-2.5 text-[11px] font-bold transition",
                      form.availability === value
                        ? value === "available"
                          ? "border-success/40 bg-success-soft text-success"
                          : value === "limited"
                            ? "border-warning/40 bg-warning-soft text-warning"
                            : "border-border bg-muted text-foreground"
                        : "bg-surface text-muted-foreground hover:bg-muted/60",
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                    {label}
                  </button>
                ))}
              </div>
            </Section>

            {/* extras */}
            <Section icon={<Barcode className="size-4" aria-hidden />} title={t("dock.extras")}>
              <ToggleRow
                label={t("editor.featured")}
                hint={t("editor.featuredHint")}
                checked={form.featured}
                onChange={(checked) => patch({ featured: checked })}
              />
              <ToggleRow
                label={t("editor.newArrival")}
                hint={t("editor.newArrivalHint")}
                checked={form.isNew}
                onChange={(checked) => patch({ isNew: checked })}
              />
            </Section>
          </div>
        </div>

        <footer className="grid gap-2 border-t bg-card/95 p-3">
          <div className="flex gap-2">
            <Button
              onClick={() => void submit("active")}
              disabled={saving || uploading}
              className="h-11 flex-1 rounded-xl font-extrabold"
            >
              <Check className="size-4" aria-hidden />
              {t("dock.publish")}
            </Button>
            <Button
              variant="outline"
              onClick={() => void submit("draft")}
              disabled={saving || uploading}
              className="h-11 rounded-xl px-3"
            >
              {t("dock.saveDraft")}
            </Button>
            <Button
              variant="ghost"
              onClick={close}
              disabled={saving}
              className="h-11 rounded-xl px-3 text-muted-foreground"
            >
              {t("common.cancel")}
            </Button>
          </div>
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

      <Dialog
        open={categoryDialog}
        onOpenChange={(open) => {
          setCategoryDialog(open);
          if (!open) setNewCategory("");
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("editor.createCategory")}</DialogTitle>
          </DialogHeader>
          <Field label={t("categories.name")} htmlFor="panel-new-category" required>
            <Input
              id="panel-new-category"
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
                const slug = slugify(newCategory) || `cat-${Date.now()}`;
                app.saveCategory({
                  slug,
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
    </aside>
  );
}
