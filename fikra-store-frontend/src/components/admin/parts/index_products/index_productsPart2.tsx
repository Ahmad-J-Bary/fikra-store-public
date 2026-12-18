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
