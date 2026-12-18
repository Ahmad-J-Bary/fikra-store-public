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
import { NO_CATEGORY, DEFAULT_COLS, TABLE_COLS, TIER_FILTERS, EXPORT_COLS, DEFAULT_EXPORT_COLS, type ColKey, type TierFilter, type ExportCol } from "@/modules/admin/products/products-shared";
import { QuickPrice } from "@/modules/admin/products/QuickPrice";
import { CsvDialog } from "@/modules/admin/products/CsvDialog";
import { BulkBar } from "@/modules/admin/products/BulkBar";
import { PdfDialog } from "@/modules/admin/products/PdfDialog";

export function Index_productsPart2(props: Record<string, any>) {
  const { app, csvOpen, deleting, list, pdfOpen, restore, selected, setCsvOpen, setDeleting, setPdfOpen, setSelected, snapshot, t } = props;
  return (
    <>
{selected.length > 0 && (
            <BulkBar
              selected={selected}
              clear={() => setSelected([])}
              snapshot={snapshot}
              restore={restore}
              onDone={() => setSelected([])}
            />
          )}

          <CsvDialog open={csvOpen} onOpenChange={setCsvOpen} />

          <PdfDialog open={pdfOpen} onOpenChange={setPdfOpen} products={list} />

          <ConfirmDialog
            open={Boolean(deleting)}
            onOpenChange={(open) => !open && setDeleting(null)}
            title={t("adminProducts.deleteTitle")}
            body={t("adminProducts.deleteBody")}
            confirmLabel={t("common.delete")}
            destructive
            onConfirm={() => {
              if (!deleting) return;
              const id = deleting.id;
              app
                .deleteProduct(id)
                .then(() => toast.success(t("common.done")))
                .catch((error: unknown) =>
                  toast.error(error instanceof Error ? error.message : t("common.error")),
                );
            }}
          />
    </>
  );
}
