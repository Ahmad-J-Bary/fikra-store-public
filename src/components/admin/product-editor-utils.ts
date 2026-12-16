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
export interface FormState {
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
  barcode: string;
  internalNote: string;
}

export const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

/** الرابط يُبنى آلياً: القسم أولاً (إن وُجد) ثم اسم المنتج، كل منهما مقطع مستقل. */
export const autoSlug = (category: string, name: string) =>
  [category, name].map(slugify).filter(Boolean).join("/");

export const num = (value: string) => (Number.isFinite(Number(value)) ? Number(value) : 0);


export const emptyForm = (): FormState => ({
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
  barcode: "",
  internalNote: "",
});

export function buildDraftProduct(
  form: FormState,
  initial: Product | undefined,
  t: (key: string) => string,
  categories: { slug: string; name: { ar: string; en: string } }[],
): Product {
const discount: Discount | null = form.discountOn
    ? { type: form.discountType, value: num(form.discountValue) }
    : null;
  const categoryName =
    categories.find((category) => category.slug === form.category)?.name.ar || form.category;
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
}

export function validateProductForm(form: FormState, t: (key: string) => string) {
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
  return next;
}

export function wrapDescription(
  description: string,
  before: string,
  after: string,
  patch: (next: { description: string }) => void,
) {
  const el = document.getElementById("editor-description") as HTMLTextAreaElement | null;
  if (!el) return;
  const start = el.selectionStart;
  const end = el.selectionEnd;
  const value = `${description.slice(0, start)}${before}${description.slice(start, end)}${after}${description.slice(end)}`;
  patch({ description: value });
}

export async function uploadEditorMedia(opts: {
  files: FileList | null;
  images: string[];
  videoUrl: string;
  uploadMedia: (files: File[]) => Promise<{ kind: string; url: string }[]>;
  patch: (next: { images: string[]; videoUrl: string }) => void;
  setUploading: (value: { done: number; total: number; failed: boolean } | null) => void;
  toast: { success: (msg: string) => void; error: (msg: string) => void };
  t: (key: string) => string;
}) {
  const { files, images, videoUrl, uploadMedia, patch, setUploading, toast, t } = opts;
  const list = Array.from(files ?? []);
  if (list.length === 0) return;
  setUploading({ done: 0, total: list.length, failed: false });
  try {
    const created = await uploadMedia(list);
    const urls = created.map((item) => item.url);
    const videos = created.filter((item) => item.kind === "video").map((item) => item.url);
    patch({
      images: [
        ...images,
        ...created.map((item) => item.url).filter((url) => !videos.includes(url)),
      ],
      videoUrl: videos[0] ?? videoUrl,
    });
    setUploading({ done: list.length, total: list.length, failed: false });
    if (urls.length > 0) toast.success(t("common.done"));
    window.setTimeout(() => setUploading(null), 600);
  } catch (error) {
    setUploading({ done: 0, total: list.length, failed: true });
    toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
    window.setTimeout(() => setUploading(null), 1200);
  }
}
