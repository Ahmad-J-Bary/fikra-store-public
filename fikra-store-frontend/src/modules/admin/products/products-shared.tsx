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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
export type ColKey =
  | "image"
  | "name"
  | "barcode"
  | "category"
  | "price"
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
  "availability",
  "status",
  "featured",
  "updated",
];

export const TIER_FILTERS: { value: TierFilter; key: string }[] = [
  { value: "all", key: "adminProducts.tierAll" },
  { value: "retail", key: "adminProducts.tierRetail" },
  { value: "half", key: "adminProducts.tierHalf" },
  { value: "wholesale", key: "adminProducts.tierWholesale" },
];

export const matchesTier = (product: Product, filter: TierFilter): boolean => {
  switch (filter) {
    case "retail":
      return product.visibleToRetail !== false;
    case "half":
      return product.visibleToHalf !== false;
    case "wholesale":
      return product.visibleToWholesale !== false;
    default:
      return true;
  }
};

export type ExportCol =
  | "image"
  | "name"
  | "barcode"
  | "category"
  | "price"
  | "availability"
  | "status"
  | "featured"
  | "updated";

export const EXPORT_COLS: ExportCol[] = [
  "image",
  "name",
  "barcode",
  "category",
  "price",
  "availability",
  "status",
  "featured",
  "updated",
];

export const DEFAULT_EXPORT_COLS: Record<ExportCol, boolean> = {
  image: true,
  name: true,
  barcode: false,
  category: false,
  price: true,
  availability: false,
  status: false,
  featured: false,
  updated: false,
};

