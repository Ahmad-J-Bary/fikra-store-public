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
export function BulkBar({
  selected,
  clear,
  snapshot,
  restore,
  onDone,
}: {
  selected: string[];
  clear: () => void;
  snapshot: () => void;
  restore: () => void;
  onDone: () => void;
}) {
  const app = useApp();
  const { t } = app;
  return (
    <div className="fixed inset-x-0 bottom-12 z-40 px-3">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-2xl border bg-ink p-2 text-ink-foreground shadow-lift">
        <span className="rounded-full bg-current/10 px-2.5 py-1 text-xs font-black">
          <span className="ltr-iso">{selected.length}</span> {t("adminProducts.bulkBar")}
        </span>
        <Select
          onValueChange={(value) => {
            snapshot();
            selected.forEach((id) => app.setAvailability(id, value as Availability));
            toast.success(t("adminProducts.bulkDone"), {
              action: { label: t("common.undo"), onClick: restore },
            });
            onDone();
          }}
        >
          <SelectTrigger
            className="h-9 w-36 border-current/25 bg-current/10 text-xs text-ink-foreground"
            aria-label={t("adminProducts.bulkAvailability")}
          >
            <SelectValue placeholder={t("adminProducts.bulkAvailability")} />
          </SelectTrigger>
          <SelectContent>
            {(["available", "limited", "soldout"] as Availability[]).map((value) => (
              <SelectItem key={value} value={value}>
                {t(`status.${value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          onValueChange={(value) => {
            const slug = value === NO_CATEGORY ? "" : value;
            snapshot();
            selected.forEach((id) => app.setProductCategory(id, slug));
            toast.success(t("adminProducts.bulkDone"), {
              action: { label: t("common.undo"), onClick: restore },
            });
            onDone();
          }}
        >
          <SelectTrigger
            className="h-9 w-36 border-current/25 bg-current/10 text-xs text-ink-foreground"
            aria-label={t("adminProducts.bulkCategory")}
          >
            <SelectValue placeholder={t("adminProducts.bulkCategory")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_CATEGORY}>{t("adminProducts.noCategory")}</SelectItem>
            {app.categories.map((category) => (
              <SelectItem key={category.slug} value={category.slug}>
                {category.name.ar}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {[
          {
            key: "activate",
            label: t("adminProducts.bulkActivate"),
            run: () => selected.forEach((id) => app.setProductStatus(id, "active")),
          },
          {
            key: "deactivate",
            label: t("adminProducts.bulkDeactivate"),
            run: () => selected.forEach((id) => app.setProductStatus(id, "draft")),
          },
          {
            key: "feature",
            label: t("adminProducts.bulkFeature"),
            run: () =>
              selected.forEach((id) => {
                if (!app.productById(id)?.featured) app.toggleFeatured(id);
              }),
          },
        ].map((action) => (
          <button
            key={action.key}
            type="button"
            onClick={() => {
              snapshot();
              action.run();
              toast.success(t("adminProducts.bulkDone"), {
                action: { label: t("common.undo"), onClick: restore },
              });
              onDone();
            }}
            className="min-h-9 rounded-lg bg-current/10 px-2.5 text-[11px] font-bold hover:bg-current/20"
          >
            {action.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            const ids = [...selected];
            onDone();
            void Promise.all(ids.map((id) => app.deleteProduct(id)))
              .then(() => toast.success(t("adminProducts.bulkDone")))
              .catch((error: unknown) =>
                toast.error(error instanceof Error ? error.message : t("common.error")),
              );
          }}
          className="min-h-9 rounded-lg bg-danger px-2.5 text-[11px] font-bold text-on-danger hover:opacity-90"
        >
          {t("adminProducts.bulkDelete")}
        </button>
        <button
          type="button"
          onClick={clear}
          className="ms-auto min-h-9 px-2 text-xs font-bold underline-offset-2 hover:underline"
        >
          {t("common.cancel")}
        </button>
      </div>
    </div>
  );
}

