import type {
  Category,
  CommissionStatus,
  MediaItem,
  Order,
  OrderStatus,
  Product,
} from "@fikra/types";
import type { ApiCategory, ApiMedia, ApiOrder, ApiProduct } from "./types.ts";

export function tierQuery(tier?: string, phone?: string): string {
  const params = new URLSearchParams();
  if (tier) params.set("tier", tier);
  if (phone) params.set("phone", phone);
  const text = params.toString();
  return text ? `?${text}` : "";
}

export function toCategory(c: ApiCategory): Category {
  return {
    slug: c.slug,
    name: c.name,
    active: c.active,
    order: c.order,
    image: c.image || undefined,
    visibleToRetail: c.visibleToRetail,
    visibleToHalf: c.visibleToHalf,
    visibleToWholesale: c.visibleToWholesale,
  };
}

export function toProduct(p: ApiProduct): Product {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    details: p.details,
    category: p.category,
    priceUsd: p.priceUsd,
    wholesalePrice: p.wholesalePriceUsd ?? undefined,
    halfWholesalePrice: p.halfWholesalePriceUsd ?? undefined,
    visibleToRetail: p.visibleToRetail,
    visibleToHalf: p.visibleToHalf,
    visibleToWholesale: p.visibleToWholesale,
    discount:
      p.discount &&
      (p.discount.type === "percent" || p.discount.type === "amount") &&
      p.discount.value > 0
        ? { type: p.discount.type, value: p.discount.value }
        : null,
    availability: p.availability as Product["availability"],
    status: p.status === "draft" || p.status === "unpublished" ? "draft" : "active",
    featured: p.featured,
    isNew: p.isNew,
    hues: p.hues.length > 0 ? p.hues : [142, 86],
    images: p.images ?? [],
    colors: (p.colors ?? []).map((color) => ({
      id: color.id,
      name: color.name,
      hex: color.hex || undefined,
      image: color.image || undefined,
    })),
    videoUrl: p.videoUrl ?? undefined,
    stock: p.stock,
    barcode: p.barcode ?? undefined,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

export function toMedia(m: ApiMedia): MediaItem {
  return {
    id: m.id,
    name: m.originalName,
    url: m.url,
    kind: m.kind === "video" ? "video" : "image",
    mime: m.mime,
    size: m.sizeBytes,
    createdAt: m.createdAt,
    usedIn: m.usedIn,
  };
}

export function productPayload(p: Product) {
  const half =
    p.halfWholesalePrice != null && p.halfWholesalePrice > 0 ? p.halfWholesalePrice : null;
  const wholesale = p.wholesalePrice != null && p.wholesalePrice > 0 ? p.wholesalePrice : null;
  return {
    name_ar: p.name.ar,
    name_en: p.name.ar,
    description_ar: p.description.ar,
    description_en: p.description.ar,
    details_ar: p.details.ar,
    details_en: p.details.ar,
    category: p.category,
    price_usd: p.priceUsd,
    wholesale_price_usd: wholesale,
    half_wholesale_price_usd: half,
    visible_to_retail: p.visibleToRetail ?? true,
    visible_to_half: half != null && (p.visibleToHalf ?? true),
    visible_to_wholesale: wholesale != null && (p.visibleToWholesale ?? true),
    discount: p.discount ? { type: p.discount.type, value: p.discount.value } : null,
    availability: p.availability,
    status: p.status,
    featured: p.featured,
    is_new: p.isNew,
    hues: p.hues,
    images: p.images ?? [],
    colors: (p.colors ?? []).map((color) => ({
      id: color.id,
      name: color.name,
      hex: color.hex ?? null,
      image: color.image ?? null,
    })),
    video_url: p.videoUrl ?? null,
    stock: p.stock ?? 0,
    barcode: p.barcode || null,
  };
}

export function toOrder(o: ApiOrder): Order {
  return {
    ...(o.id ? { id: o.id } : {}),
    no: o.no,
    customerId: o.customerId ?? undefined,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    city: o.city,
    address: o.address,
    note: o.note,
    lines: o.lines.map((line) => ({
      productId: line.productId,
      name: line.name,
      unitUsd: line.unitUsd,
      qty: line.qty,
      discountPct: line.discountPct,
      ...(line.colorName ? { colorName: line.colorName } : {}),
      ...(line.colorHex ? { colorHex: line.colorHex } : {}),
    })),
    shippingUsd: o.shippingUsd ?? 0,
    status: (o.status === "preparing" || o.status === "ready"
      ? "confirmed"
      : o.status) as OrderStatus,
    paymentStatus: o.paymentStatus === "paid" ? "paid" : "unpaid",
    paymentCurrency: o.paymentCurrency === "SYP" ? "SYP" : "USD",
    ...(typeof o.paymentRate === "number" && o.paymentRate > 0
      ? { paymentRate: o.paymentRate }
      : {}),
    internalNotes: "",
    createdAt: o.createdAt,
    couponCode: o.couponCode ?? undefined,
    couponDiscountUsd: o.couponDiscountUsd ?? 0,
    personalDiscountPct: o.personalDiscountPct ?? 0,
    personalDiscountUsd: o.personalDiscountUsd ?? 0,
    ...(o.invoicePdfToken ? { invoicePdfToken: o.invoicePdfToken } : {}),
    invoicePdfReady: Boolean(o.invoicePdfReady),
    marketerId: o.marketerId ?? undefined,
    marketerName: o.marketerName ?? undefined,
    commissionPct: o.commissionPct ?? 0,
    commissionUsd: o.commissionUsd ?? 0,
    commissionStatus: (o.commissionStatus ?? "none") as CommissionStatus,
  };
}
