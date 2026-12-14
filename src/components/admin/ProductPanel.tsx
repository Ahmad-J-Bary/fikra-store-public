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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  visibleToRetail: true,
  visibleToHalf: true,
  visibleToWholesale: true,
  discountOn: false,
  discountType: "percent",
  discountValue: "",
  halfDiscountOn: false,
  halfDiscountType: "percent",
  halfDiscountValue: "",
  wholesaleDiscountOn: false,
  wholesaleDiscountType: "percent",
  wholesaleDiscountValue: "",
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

const availabilitySegments = [
  {
    value: "available",
    Icon: Check,
    thumb: "bg-success-soft ring-success/25",
    text: "text-success",
  },
  {
    value: "limited",
    Icon: CircleMinus,
    thumb: "bg-warning-soft ring-warning/25",
    text: "text-warning",
  },
  {
    value: "soldout",
    Icon: Ban,
    thumb: "bg-muted ring-border",
    text: "text-foreground",
  },
] as const satisfies ReadonlyArray<{
  value: Availability;
  Icon: typeof Check;
  thumb: string;
  text: string;
}>;

/** Compact three-way switch: one track, one sliding thumb, no extra height. */
function AvailabilitySegmented({
  value,
  onChange,
  labels,
}: {
  value: Availability;
  onChange: (next: Availability) => void;
  labels: Record<Availability, string>;
}) {
  const index = Math.max(
    0,
    availabilitySegments.findIndex((option) => option.value === value),
  );
  const active = availabilitySegments[index];

  return (
    <div
      role="radiogroup"
      className="relative rounded-full bg-surface-muted p-1 ring-1 ring-border/60"
    >
      <div className="relative grid grid-cols-3">
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 w-1/3 rounded-full shadow-sm ring-1 transition-[inset-inline-start,background-color] duration-300 ease-out",
            active?.thumb,
          )}
          style={{ insetInlineStart: `${index * (100 / 3)}%` }}
        />
        {availabilitySegments.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              className={cn(
                "flex min-h-11 items-center justify-center gap-1.5 rounded-full px-1 py-2.5 text-[11px] font-extrabold transition-colors md:py-1.5",
                selected ? option.text : "text-muted-foreground hover:text-foreground",
              )}
            >
              <option.Icon className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{labels[option.value]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Small title that labels one block of a tab. */
function BlockTitle({
  icon,
  title,
  hint,
}: {
  icon?: React.ReactNode;
  title: string;
  hint?: string | undefined;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {icon && <span className="text-muted-foreground">{icon}</span>}
      <h4 className="text-[11px] font-black text-muted-foreground">{title}</h4>
      {hint && <span className="ms-auto text-[10px] text-muted-foreground">{hint}</span>}
    </div>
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

/** Amount field with the currency symbol in its label. */
function PriceField({
  id,
  label,
  value,
  onChange,
  required = false,
  error,
  unit,
  numeric = false,
  placeholder = "0.00",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  error?: string | undefined;
  unit?: string | undefined;
  numeric?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="grid gap-1">
      <label
        htmlFor={id}
        className="flex min-w-0 items-center gap-1 text-[11px] font-bold text-muted-foreground"
      >
        <span className="min-w-0">{label}</span>
        {required && <span className="text-danger">*</span>}
        {unit && (
          <span className="ltr-iso ms-auto rounded bg-surface-muted px-1 text-[10px] font-black text-foreground">
            {unit}
          </span>
        )}
      </label>
      <Input
        id={id}
        value={value}
        inputMode={numeric ? "numeric" : "decimal"}
        onChange={(event) =>
          onChange(
            numeric
              ? event.target.value.replace(/[^\d]/g, "")
              : event.target.value.replace(/[^\d.]/g, ""),
          )
        }
        className={cn("ltr-iso h-11 text-base font-black md:h-9 md:text-xs", error && "border-danger")}
        placeholder={placeholder}
      />
      {error && (
        <p role="alert" className="text-[10px] font-bold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** One discount for one price tier: amount or percent, with the final price. */
function DiscountBlock({
  label,
  on,
  type,
  value,
  error,
  finalText,
  onToggle,
  onType,
  onValue,
}: {
  label: string;
  on: boolean;
  type: "amount" | "percent";
  value: string;
  error?: string | undefined;
  finalText: string;
  onToggle: (on: boolean) => void;
  onType: (type: "amount" | "percent") => void;
  onValue: (value: string) => void;
}) {
  const { t } = useApp();
  return (
    <div
      className={cn(
        "rounded-xl border px-2 py-1.5 transition",
        on ? "border-primary/40 bg-accent/40" : "bg-surface",
      )}
    >
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 text-[11px] font-bold">{label}</span>
        <Switch checked={on} onCheckedChange={onToggle} aria-label={label} className="scale-90" />
      </div>
      {on && (
        <div className="mt-1.5 grid gap-1.5">
          <div className="flex items-center gap-1.5">
            <div className="flex shrink-0 rounded-lg border bg-surface-muted/60 p-0.5" role="group">
              {(["amount", "percent"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => onType(option)}
                  aria-pressed={type === option}
                  className={cn(
                    "h-10 rounded-md px-3 text-[11px] font-bold transition md:h-7 md:px-2",
                    type === option
                      ? "bg-primary text-primary-foreground shadow-card"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {option === "amount" ? t("editor.amount") : t("editor.percentage")}
                </button>
              ))}
            </div>
            <Input
              value={value}
              inputMode="decimal"
              aria-label={t("editor.discountValue")}
              placeholder={t("editor.discountValue")}
              onChange={(event) => onValue(event.target.value.replace(/[^\d.]/g, ""))}
              className={cn("ltr-iso h-11 flex-1 text-base md:h-8 md:text-xs", error && "border-danger")}
            />
          </div>
          {error ? (
            <p role="alert" className="text-[10px] font-bold text-danger">
              {error}
            </p>
          ) : (
            <p className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-muted-foreground">{t("editor.resultFinal")}</span>
              <span className="ltr-iso font-black text-primary">{finalText}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- panel ---------------- */

type TabKey = "basics" | "price" | "extra";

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
  const [tab, setTab] = useState<TabKey>("basics");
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
      sku: product.sku ?? "",
      barcode: product.barcode ?? "",
    };
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string | undefined>>>({});
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [leaveDialog, setLeaveDialog] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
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

  const prices = useMemo(() => {
    const price = num(form.price);
    const half = num(form.halfWholesalePrice);
    const wholesale = num(form.wholesalePrice);
    const compute = (base: number, on: boolean, type: "amount" | "percent", raw: string) => {
      const value = num(raw);
      if (!on || value <= 0) return base;
      return Math.max(0, type === "percent" ? base - (base * value) / 100 : base - value);
    };
    return {
      price,
      final: compute(price, form.discountOn, form.discountType, form.discountValue),
      half,
      halfFinal: compute(half, form.halfDiscountOn, form.halfDiscountType, form.halfDiscountValue),
      wholesale,
      wholesaleFinal: compute(
        wholesale,
        form.wholesaleDiscountOn,
        form.wholesaleDiscountType,
        form.wholesaleDiscountValue,
      ),
    };
  }, [form]);

  const symbol = currencySymbol(app.settings.baseCurrency);
  const money = (value: number) => formatMoneyLabel(value, app.settings.baseCurrency);

  const validate = () => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) next.name = t("checkout.requiredField");
    if (!form.category) next.category = t("checkout.requiredField");
    if (num(form.price) <= 0) next.price = t("checkout.requiredField");
    if (form.discountOn && num(form.discountValue) >= num(form.price))
      next.discountValue = t("editor.discountError");
    if (
      num(form.halfMinQty) > 0 &&
      num(form.wholesaleMinQty) > 0 &&
      num(form.wholesaleMinQty) <= num(form.halfMinQty)
    )
      next.wholesaleMinQty = t("editor.rangeError");
    if (
      form.halfDiscountOn &&
      num(form.halfWholesalePrice) > 0 &&
      num(form.halfDiscountValue) >= num(form.halfWholesalePrice)
    )
      next.halfDiscountValue = t("editor.discountError");
    if (
      form.wholesaleDiscountOn &&
      num(form.wholesalePrice) > 0 &&
      num(form.wholesaleDiscountValue) >= num(form.wholesalePrice)
    )
      next.wholesaleDiscountValue = t("editor.discountError");
    setErrors(next);
    return next;
  };

  const editingId = product && !duplicate ? product.id : undefined;

  const submit = async (status: ProductStatus) => {
    const next = validate();
    if (Object.keys(next).length > 0) {
      setTab(next.price ? "price" : "basics");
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
      halfWholesalePrice: prices.halfFinal > 0 ? prices.halfFinal : undefined,
      wholesalePrice: prices.wholesaleFinal > 0 ? prices.wholesaleFinal : undefined,
      halfWholesaleMinQty: num(form.halfMinQty) > 0 ? num(form.halfMinQty) : undefined,
      wholesaleMinQty: num(form.wholesaleMinQty) > 0 ? num(form.wholesaleMinQty) : undefined,
      visibleToRetail: form.visibleToRetail,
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

  const tabs: Array<{ key: TabKey; label: string; Icon: typeof Info }> = [
    { key: "basics", label: t("dock.sectionBasics"), Icon: Info },
    { key: "price", label: t("dock.pricing"), Icon: Wallet },
    { key: "extra", label: t("dock.other"), Icon: Sparkles },
  ];

  return (
    <AdminSheet
      onClose={close}
      label={t("dock.title")}
    >
      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as TabKey)}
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

          <TabsList className="mt-2.5 grid h-auto w-full grid-cols-3 items-stretch gap-0.5 rounded-2xl border border-border bg-surface p-1 md:mt-2 md:rounded-xl">
            {tabs.map((item) => (
              <TabsTrigger
                key={item.key}
                value={item.key}
                className="flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-1 text-[11px] font-extrabold text-muted-foreground hover:bg-surface-muted hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-card data-[state=active]:hover:bg-primary md:h-8 md:rounded-lg md:text-[11px]"
              >
                <item.Icon className="size-4 shrink-0 md:size-3.5" aria-hidden />
                <span className="truncate">{item.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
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

          {/* 1. basics */}
          <TabsContent value="basics" className="mt-0 grid gap-2.5">
            <PanelSection icon={<Info className="size-3.5" aria-hidden />} title={t("dock.basics")}>
              <div className="grid grid-cols-1 items-start gap-2 min-[420px]:grid-cols-[minmax(0,1fr)_7rem]">
                <Field label={t("editor.name")} htmlFor="panel-name" required error={errors.name}>
                  <Input
                    id="panel-name"
                    value={form.name}
                    maxLength={80}
                    onChange={(event) => {
                      patch({ name: event.target.value });
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    placeholder={t("editor.namePlaceholder")}
                    className="h-11 text-base md:h-9 md:text-xs"
                  />
                </Field>
                <Field
                  label={t("editor.barcode")}
                  htmlFor="panel-barcode"
                  error={errors.barcode}
                  hint={t("editor.barcodeOptional")}
                >
                  <Input
                    id="panel-barcode"
                    value={form.barcode}
                    inputMode="numeric"
                    onChange={(event) => {
                      patch({ barcode: event.target.value });
                      if (errors.barcode) setErrors((prev) => ({ ...prev, barcode: undefined }));
                    }}
                    className="ltr-iso h-11 text-base md:h-9 md:text-xs"
                    placeholder="6130000000000"
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 items-start gap-2 min-[420px]:grid-cols-2">
                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-bold">
                      {t("editor.category")} <span className="text-danger">*</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCategoryOpen((open) => !open)}
                      aria-expanded={categoryOpen}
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
                      className={cn("h-11 text-base md:text-sm", errors.category && "border-danger")}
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
                        className="h-11 flex-1 border-0 bg-transparent px-1.5 text-base shadow-none focus-visible:ring-0 md:h-7 md:text-xs"
                      />
                      <Button
                        size="sm"
                        disabled={!newCategory.trim()}
                        onClick={addCategory}
                        className="h-11 rounded-md px-3 text-[11px] font-bold md:h-7 md:px-2"
                      >
                        {t("common.add")}
                      </Button>
                    </div>
                  )}
                </div>

                <div className="grid gap-1.5">
                  <label htmlFor="panel-description" className="text-sm font-bold">
                    {t("editor.description")}
                  </label>
                  <Textarea
                    id="panel-description"
                    value={form.description}
                    maxLength={500}
                    rows={3}
                    onChange={(event) => patch({ description: event.target.value })}
                    placeholder={t("editor.descriptionPlaceholder")}
                    className="min-h-[4.75rem] text-base md:text-xs"
                  />
                </div>
              </div>
            </PanelSection>

            <PanelSection
              icon={<ImagePlus className="size-3.5" aria-hidden />}
              title={t("editor.media")}
              badge={form.images.length > 0 ? String(form.images.length) : undefined}
              defaultOpen={false}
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
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => imagesInput.current?.click()}
                  disabled={uploading}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border bg-surface px-2 text-[11px] font-bold text-muted-foreground transition hover:border-primary/50 hover:bg-accent/40 hover:text-foreground disabled:opacity-60 md:h-9"
                >
                  <Upload className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">
                    {uploading ? t("editor.uploading") : t("dock.chooseImage")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => videoInput.current?.click()}
                  disabled={uploading}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border bg-surface px-2 text-[11px] font-bold text-muted-foreground transition hover:border-primary/50 hover:bg-accent/40 hover:text-foreground disabled:opacity-60 md:h-9"
                >
                  <Video className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{t("dock.chooseVideo")}</span>
                </button>
              </div>

              <p className="text-[10px] leading-snug text-muted-foreground">
                {form.images.length === 0 ? t("dock.noImages") : t("dock.mediaBody")}
              </p>

              {(form.images.length > 0 || form.videoUrl) && (
                <ul className="grid grid-cols-3 gap-1.5 min-[420px]:grid-cols-4">
                  {form.videoUrl && (
                    <li className="group relative overflow-hidden rounded-xl border bg-ink">
                      <video
                        src={mediaUrl(form.videoUrl)}
                        muted
                        playsInline
                        preload="metadata"
                        aria-label={t("dock.videoTag")}
                        className="aspect-square w-full bg-ink object-cover"
                      />
                      <span className="pointer-events-none absolute inset-0 grid place-items-center bg-ink/40">
                        <span className="grid size-7 place-items-center rounded-full bg-white/90 text-ink">
                          <Play className="size-3.5 translate-x-px" aria-hidden />
                        </span>
                      </span>
                      <span className="absolute start-1 top-1 inline-flex items-center gap-0.5 rounded bg-primary px-1 py-0.5 text-[8px] font-black text-primary-foreground">
                        <Video className="size-2.5" aria-hidden />
                        {t("dock.videoTag")}
                      </span>
                      <button
                        type="button"
                        aria-label={t("dock.removeVideo")}
                        onClick={() => patch({ videoUrl: "" })}
                        className="absolute end-1 top-1 grid size-8 place-items-center rounded-lg bg-danger text-on-danger opacity-100 transition focus-visible:opacity-100 md:size-6 md:opacity-0 md:group-hover:opacity-100"
                      >
                        <X className="size-3" aria-hidden />
                      </button>
                    </li>
                  )}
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
                        className="absolute end-1 top-1 grid size-8 place-items-center rounded-lg bg-danger text-on-danger opacity-100 transition focus-visible:opacity-100 md:size-6 md:opacity-0 md:group-hover:opacity-100"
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
                          className="absolute inset-x-1 bottom-1 rounded bg-black/60 py-1 text-[10px] font-bold text-white opacity-100 transition focus-visible:opacity-100 md:py-0.5 md:text-[9px] md:opacity-0 md:group-hover:opacity-100"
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
            </PanelSection>
          </TabsContent>

          {/* 2. price */}
          <TabsContent value="price" className="mt-0 grid gap-2.5">
            <PanelSection
              icon={<Wallet className="size-3.5" aria-hidden />}
              title={t("editor.tierRetail")}
              badge={prices.price > 0 ? money(prices.final) : undefined}
            >
              <PriceField
                id="panel-price"
                label={t("editor.basePrice")}
                unit={symbol}
                required
                error={errors.price}
                value={form.price}
                onChange={(value) => {
                  patch({ price: value });
                  if (errors.price) setErrors((prev) => ({ ...prev, price: undefined }));
                }}
              />
              <DiscountBlock
                label={t("editor.discountToggle")}
                on={form.discountOn}
                type={form.discountType}
                value={form.discountValue}
                error={errors.discountValue}
                finalText={money(prices.final)}
                onToggle={(on) => patch({ discountOn: on })}
                onType={(type) => patch({ discountType: type })}
                onValue={(value) => {
                  patch({ discountValue: value });
                  if (errors.discountValue)
                    setErrors((prev) => ({ ...prev, discountValue: undefined }));
                }}
              />
              <SwitchRow
                label={t("editor.showToRetail")}
                checked={form.visibleToRetail}
                onChange={(checked) => patch({ visibleToRetail: checked })}
              />
            </PanelSection>

            <PanelSection
              icon={<Tags className="size-3.5" aria-hidden />}
              title={t("editor.tierHalf")}
              badge={prices.half > 0 ? money(prices.halfFinal) : undefined}
              defaultOpen={false}
            >
              <div className="grid grid-cols-1 items-start gap-2 min-[420px]:grid-cols-[minmax(0,1fr)_6.5rem]">
                <PriceField
                  id="panel-half-price"
                  label={t("editor.halfWholesalePrice")}
                  unit={symbol}
                  value={form.halfWholesalePrice}
                  onChange={(value) => patch({ halfWholesalePrice: value })}
                />
                <PriceField
                  id="panel-half-min-qty"
                  label={t("editor.halfMinQty")}
                  numeric
                  placeholder="4"
                  value={form.halfMinQty}
                  onChange={(value) => patch({ halfMinQty: value })}
                />
              </div>
              <DiscountBlock
                label={t("editor.discountToggle")}
                on={form.halfDiscountOn}
                type={form.halfDiscountType}
                value={form.halfDiscountValue}
                error={errors.halfDiscountValue}
                finalText={money(prices.halfFinal)}
                onToggle={(on) => patch({ halfDiscountOn: on })}
                onType={(type) => patch({ halfDiscountType: type })}
                onValue={(value) => {
                  patch({ halfDiscountValue: value });
                  if (errors.halfDiscountValue)
                    setErrors((prev) => ({ ...prev, halfDiscountValue: undefined }));
                }}
              />
              <SwitchRow
                label={t("editor.showToHalf")}
                checked={form.visibleToHalf}
                onChange={(checked) => patch({ visibleToHalf: checked })}
              />
            </PanelSection>

            <PanelSection
              icon={<Boxes className="size-3.5" aria-hidden />}
              title={t("editor.tierWholesale")}
              badge={prices.wholesale > 0 ? money(prices.wholesaleFinal) : undefined}
              defaultOpen={false}
            >
              <div className="grid grid-cols-1 items-start gap-2 min-[420px]:grid-cols-[minmax(0,1fr)_6.5rem]">
                <PriceField
                  id="panel-wholesale-price"
                  label={t("editor.wholesalePrice")}
                  unit={symbol}
                  value={form.wholesalePrice}
                  onChange={(value) => patch({ wholesalePrice: value })}
                />
                <PriceField
                  id="panel-wholesale-min-qty"
                  label={t("editor.wholesaleMinQty")}
                  numeric
                  placeholder="9"
                  error={errors.wholesaleMinQty}
                  value={form.wholesaleMinQty}
                  onChange={(value) => {
                    patch({ wholesaleMinQty: value });
                    if (errors.wholesaleMinQty)
                      setErrors((prev) => ({ ...prev, wholesaleMinQty: undefined }));
                  }}
                />
              </div>
              <DiscountBlock
                label={t("editor.discountToggle")}
                on={form.wholesaleDiscountOn}
                type={form.wholesaleDiscountType}
                value={form.wholesaleDiscountValue}
                error={errors.wholesaleDiscountValue}
                finalText={money(prices.wholesaleFinal)}
                onToggle={(on) => patch({ wholesaleDiscountOn: on })}
                onType={(type) => patch({ wholesaleDiscountType: type })}
                onValue={(value) => {
                  patch({ wholesaleDiscountValue: value });
                  if (errors.wholesaleDiscountValue)
                    setErrors((prev) => ({ ...prev, wholesaleDiscountValue: undefined }));
                }}
              />
              <SwitchRow
                label={t("editor.showToWholesale")}
                checked={form.visibleToWholesale}
                onChange={(checked) => patch({ visibleToWholesale: checked })}
              />
            </PanelSection>
          </TabsContent>

          {/* 3. extra */}
          <TabsContent value="extra" className="mt-0 grid gap-3">
            <div className="grid gap-1.5">
              <BlockTitle
                icon={<Truck className="size-3.5" aria-hidden />}
                title={t("dock.availability")}
              />
              <AvailabilitySegmented
                value={form.availability}
                onChange={(value) => patch({ availability: value })}
                labels={{
                  available: t("status.available"),
                  limited: t("status.limited"),
                  soldout: t("status.soldout"),
                }}
              />
            </div>

            <div className="mt-1 grid gap-3 border-t pt-3">
              <BlockTitle title={t("dock.extras")} />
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
            </div>
          </TabsContent>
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
      </Tabs>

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
