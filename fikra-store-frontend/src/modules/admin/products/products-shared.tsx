import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  FileDown,
  FileUp,
  LayoutGrid,
  List,
  MoreHorizontal,
  Package,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { mediaUrl } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { exportTablePdf, type PdfCell } from "@/shared/lib/pdf-export";
import { finalUsd, type Availability, type Product, type ProductStatus } from "@/shared/lib/mock";
import { formatMoney, type Currency } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { AdminPage } from "@/modules/admin/AdminPage";
import { AdminSearch } from "@/modules/admin/AdminToolbar";
import { ConfirmDialog, EmptyState, PriceBlock, ProductStatusBadge } from "@/shared/kit";
import { ProductArt } from "@/modules/storefront/components/ProductArt";
import { ProductPanel } from "@/modules/admin/ProductPanel";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import { Switch } from "@/shared/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
export type ColKey =
  | "image"
  | "name"
  | "barcode"
  | "category"
  | "price"
  | "priceSyp"
  | "halfUsd"
  | "halfSyp"
  | "wholesaleUsd"
  | "wholesaleSyp"
  | "availability"
  | "status"
  | "featured"
  | "updated";

/** Admin-only filter on the wholesale prices and who may see the product. */
export type TierFilter = "all" | "retail" | "half" | "wholesale";

/** A product may have no category. Radix Select needs a real value for that row. */
export const NO_CATEGORY = "__none__";

export const DEFAULT_COLS: Record<ColKey, boolean> = {
  image: true,
  name: true,
  barcode: true,
  category: true,
  price: true,
  priceSyp: false,
  halfUsd: false,
  halfSyp: false,
  wholesaleUsd: false,
  wholesaleSyp: false,
  availability: true,
  status: true,
  featured: true,
  updated: false,
};

/** Same order as the table columns, so the selector reads the same way. */
export const TABLE_COLS: ColKey[] = [
  "image",
  "name",
  "barcode",
  "category",
  "price",
  "priceSyp",
  "halfUsd",
  "halfSyp",
  "wholesaleUsd",
  "wholesaleSyp",
  "availability",
  "status",
  "featured",
  "updated",
];

export const COL_LABEL_KEYS: Record<ColKey, string> = {
  image: "adminProducts.colImage",
  name: "adminProducts.colName",
  barcode: "adminProducts.colBarcode",
  category: "common.category",
  price: "adminProducts.colPrice",
  priceSyp: "adminProducts.colRetailSyp",
  halfUsd: "adminProducts.colHalfUsd",
  halfSyp: "adminProducts.colHalfSyp",
  wholesaleUsd: "adminProducts.colWholesaleUsd",
  wholesaleSyp: "adminProducts.colWholesaleSyp",
  availability: "adminProducts.colAvailability",
  status: "adminProducts.colStatus",
  featured: "adminProducts.colFeatured",
  updated: "adminProducts.colUpdated",
};

/** Table prices stay in the column currency. Empty tier prices show "-". */
export function formatTablePrice(usd: number | null | undefined, currency: Currency): string {
  if (usd == null || !Number.isFinite(usd) || usd <= 0) return "-";
  return formatMoney(usd, currency, "ar");
}

export function retailUsd(product: Product): number {
  return finalUsd(product);
}

export function tierUsd(product: Product, tier: "half" | "wholesale"): number | undefined {
  const value = tier === "half" ? product.halfWholesalePrice : product.wholesalePrice;
  return value != null && value > 0 ? value : undefined;
}

export const TIER_FILTERS: { value: TierFilter; key: string }[] = [
  { value: "all", key: "adminProducts.tierAll" },
  { value: "retail", key: "adminProducts.tierRetail" },
  { value: "half", key: "adminProducts.tierHalf" },
  { value: "wholesale", key: "adminProducts.tierWholesale" },
];

const PRICE_COLS: ColKey[] = [
  "price",
  "priceSyp",
  "halfUsd",
  "halfSyp",
  "wholesaleUsd",
  "wholesaleSyp",
];

/** The default dollar column for a chosen price tier. */
export const TIER_PRICE_COL: Record<Exclude<TierFilter, "all">, ColKey> = {
  retail: "price",
  half: "halfUsd",
  wholesale: "wholesaleUsd",
};

/** The matching lira column, which the admin may show while that tier is filtered. */
export const TIER_SYP_COL: Record<Exclude<TierFilter, "all">, ColKey> = {
  retail: "priceSyp",
  half: "halfSyp",
  wholesale: "wholesaleSyp",
};

export type ProductColumnFilters = {
  categoryFilter: string;
  tierFilter: TierFilter;
  availability: string;
  statusFilter: string;
  featuredFilter: string;
  /** Show the filtered tier's lira column. Off until the admin turns it on. */
  tierSyp: boolean;
};

/** Columns the active filters force on or off, so the picker should not change them. */
export function columnLockedByFilters(key: ColKey, filters: ProductColumnFilters): boolean {
  if (key === "category" && filters.categoryFilter !== "all") return true;
  if (key === "availability" && filters.availability !== "all") return true;
  if (key === "status" && filters.statusFilter !== "all") return true;
  if (key === "featured" && filters.featuredFilter !== "all") return true;
  if (filters.tierFilter === "all") return false;
  if (!PRICE_COLS.includes(key)) return false;
  return key !== TIER_SYP_COL[filters.tierFilter];
}

/**
 * Saved column choices, adjusted for the active filters.
 * A chosen category, availability, status, or featured filter hides that column.
 * A chosen price tier shows that tier's dollar column, and its lira column only
 * when the admin asks for it.
 */
export function columnsForFilters(
  cols: Record<ColKey, boolean>,
  filters: ProductColumnFilters,
): Record<ColKey, boolean> {
  const next = { ...cols };
  if (filters.categoryFilter !== "all") next.category = false;
  if (filters.availability !== "all") next.availability = false;
  if (filters.statusFilter !== "all") next.status = false;
  if (filters.featuredFilter !== "all") next.featured = false;
  if (filters.tierFilter !== "all") {
    const usd = TIER_PRICE_COL[filters.tierFilter];
    const syp = TIER_SYP_COL[filters.tierFilter];
    for (const key of PRICE_COLS) {
      if (key === usd) next[key] = true;
      else if (key === syp) next[key] = filters.tierSyp;
      else next[key] = false;
    }
  }
  return next;
}

export const matchesTier = (product: Product, filter: TierFilter): boolean => {
  switch (filter) {
    case "retail":
      return product.priceUsd > 0 && product.visibleToRetail !== false;
    case "half":
      return tierUsd(product, "half") != null && product.visibleToHalf !== false;
    case "wholesale":
      return tierUsd(product, "wholesale") != null && product.visibleToWholesale !== false;
    default:
      return true;
  }
};

export type ExportCol = ColKey;

export const EXPORT_COLS: ExportCol[] = TABLE_COLS;

export const DEFAULT_EXPORT_COLS: Record<ExportCol, boolean> = {
  image: true,
  name: true,
  barcode: false,
  category: false,
  price: true,
  priceSyp: false,
  halfUsd: false,
  halfSyp: false,
  wholesaleUsd: false,
  wholesaleSyp: false,
  availability: false,
  status: false,
  featured: false,
  updated: false,
};
