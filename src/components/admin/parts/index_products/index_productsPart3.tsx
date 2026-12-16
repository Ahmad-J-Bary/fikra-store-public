// @ts-nocheck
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
import { useAdminPref } from "@/lib/admin-prefs";
import { mediaUrl } from "@/lib/api";
import { useApp } from "@/lib/app-state";
import { exportTablePdf, type PdfCell } from "@/lib/pdf-export";
import { finalUsd, type Availability, type Product, type ProductStatus } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { AdminPage } from "@/components/admin/AdminPage";
import { AdminSearch } from "@/components/admin/AdminToolbar";
import { ConfirmDialog, EmptyState, PriceBlock, ProductStatusBadge } from "@/components/kit";
import { ProductArt } from "@/components/store/ProductArt";
import { ProductPanel } from "@/components/admin/ProductPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { NO_CATEGORY, DEFAULT_COLS, TABLE_COLS, TIER_FILTERS, EXPORT_COLS, DEFAULT_EXPORT_COLS, type ColKey, type TierFilter, type ExportCol } from "@/components/admin/products/products-shared";
import { QuickPrice } from "@/components/admin/products/QuickPrice";
import { CsvDialog } from "@/components/admin/products/CsvDialog";
import { BulkBar } from "@/components/admin/products/BulkBar";
import { PdfDialog } from "@/components/admin/products/PdfDialog";

import { Index_productsPart1 } from "./index_productsPart1";
import { Index_productsPart2 } from "./index_productsPart2";

export function Index_productsPart3(props: Record<string, any>) {
  const { allSelected, app, cols, csvOpen, deleting, dense, list, panelDuplicate, panelOpen, panelProduct, pdfOpen, priceOpen, q, restore, selected, setCsvOpen, setDeleting, setPanelDuplicate, setPanelOpen, setPanelProduct, setPdfOpen, setPriceOpen, setSelected, snapshot, t, view } = props;
  return (
    <>
<div dir="ltr" className="flex min-h-0 flex-1 flex-col gap-2 md:flex-row md:items-stretch">
        {panelOpen && (
          <ProductPanel
            // A new key starts a clean panel for each product, a new product, or a copy.
            key={`${panelProduct?.id ?? "new"}:${panelDuplicate ? "copy" : "edit"}`}
            product={panelProduct}
            duplicate={panelDuplicate}
            onClose={() => {
              setPanelOpen(false);
              setPanelProduct(null);
              setPanelDuplicate(false);
            }}
            onSaved={() => {
              setPanelOpen(false);
              setPanelProduct(null);
              setPanelDuplicate(false);
            }}
          />
        )}
        <div
          dir={app.isRtl ? "rtl" : "ltr"}
          className="order-2 flex min-h-0 min-w-0 flex-1 flex-col"
        >
          <Index_productsPart1 {...{ allSelected, app, cols, dense, list, priceOpen, q, selected, setDeleting, setPanelDuplicate, setPanelOpen, setPanelProduct, setPriceOpen, setSelected, t, view }} />

          <Index_productsPart2 {...{ app, csvOpen, deleting, list, pdfOpen, restore, selected, setCsvOpen, setDeleting, setPdfOpen, setSelected, snapshot, t }} />
        </div>
      </div>
    </>
  );
}
