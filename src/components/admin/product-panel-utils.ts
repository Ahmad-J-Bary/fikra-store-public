import { toast } from "sonner";
import type { Availability, Discount, Product, ProductStatus } from "@/lib/mock";

interface PanelForm {
  images: string[];
  videoUrl: string;
  name: string;
  description: string;
  category: string;
  price: string;
  wholesalePrice: string;
  halfWholesalePrice: string;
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

export const emptyForm = (): PanelForm => ({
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
  barcode: "",
});

export const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

export const num = (value: string) => (Number.isFinite(Number(value)) ? Number(value) : 0);

/* ---------------- small pieces ---------------- */


export function validatePanelForm(form: PanelForm, t: (key: string) => string) {
  const next: Partial<Record<keyof PanelForm, string>> = {};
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
  return next;
}

export function computePanelPrices(form: PanelForm) {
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
}

export function buildPanelProduct(args: {
  editingId?: string | undefined;
  product: Product | null | undefined;
  mainCategoryName?: string | undefined;
  form: PanelForm;
  prices: ReturnType<typeof computePanelPrices>;
  discount: Discount | null;
  status: ProductStatus;
}): Product {
  const { editingId, product, mainCategoryName, form, prices, discount, status } = args;
  return {
    id: editingId ?? `p-${Date.now().toString(36)}`,
    slug:
      editingId && product?.slug
        ? product.slug
        : [mainCategoryName, form.name].map((part) => (part ? slugify(part) : "")).filter(Boolean).join("/") || "product",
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
    barcode: form.barcode || undefined,
    createdAt: editingId && product?.createdAt ? product.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function uploadPanelMedia(opts: {
  files: FileList | null;
  images: string[];
  videoUrl: string;
  uploadMedia: (files: File[]) => Promise<{ kind: string; url: string }[]>;
  patch: (next: Partial<PanelForm>) => void;
  setUploading: (value: boolean) => void;
  t: (key: string) => string;
}) {
  const { files, images, videoUrl, uploadMedia, patch, setUploading, t } = opts;
  const list = Array.from(files ?? []);
  if (list.length === 0) return;
  setUploading(true);
  try {
    const created = await uploadMedia(list);
    const videos = created.filter((item) => item.kind === "video").map((item) => item.url);
    const nextImages = created.filter((item) => item.kind !== "video").map((item) => item.url);
    patch({
      images: [...images, ...nextImages],
      videoUrl: videos[0] ?? videoUrl,
    });
    toast.success(t("common.done"));
  } catch (error) {
    toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
  } finally {
    setUploading(false);
  }
}
