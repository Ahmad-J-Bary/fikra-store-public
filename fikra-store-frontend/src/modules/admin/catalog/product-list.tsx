// @ts-nocheck
import { AppLink } from "@/shared/navigation";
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
import { ProductArt } from "@/shared/brand/ProductArt";
import { storefrontUrl } from "@/shared/lib/storefront-url";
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
import {
  NO_CATEGORY,
  DEFAULT_COLS,
  TABLE_COLS,
  TIER_FILTERS,
  EXPORT_COLS,
  DEFAULT_EXPORT_COLS,
  COL_LABEL_KEYS,
  type ColKey,
  type TierFilter,
  type ExportCol,
} from "@/modules/admin/products/products-shared";
import { QuickPrice } from "@/modules/admin/products/QuickPrice";
import { CsvDialog } from "@/modules/admin/products/CsvDialog";
import { BulkBar } from "@/modules/admin/products/BulkBar";
import { PdfDialog } from "@/modules/admin/products/PdfDialog";

import { ProductRow } from "@/modules/admin/catalog/product-row";
import { ProductMobileCard } from "@/modules/admin/catalog/product-mobile-card";
export function ProductList(props: Record<string, any>) {
  const {
    allSelected,
    app,
    cols,
    dense,
    list,
    priceOpen,
    q,
    selected,
    setDeleting,
    setPanelDuplicate,
    setPanelOpen,
    setPanelProduct,
    setPriceOpen,
    setSelected,
    t,
    view,
  } = props;
  return (
    <>
      {list.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={<Package className="size-6" />}
            title={q ? t("adminProducts.filteredEmpty") : t("adminProducts.emptyTitle")}
            body={t("adminProducts.emptyBody")}
            action={
              <Button
                onClick={() => {
                  setPanelProduct(null);
                  setPanelDuplicate(false);
                  setPanelOpen(true);
                }}
              >
                {t("adminProducts.add")}
              </Button>
            }
          />
        </div>
      ) : view === "grid" ? (
        <div className="mt-3 grid min-h-0 flex-1 content-start grid-cols-1 gap-3 overflow-y-auto sm:grid-cols-2 xl:grid-cols-3">
          {list.map((product) => (
            <article
              key={product.id}
              onClick={(event) => {
                const target = event.target as HTMLElement;
                if (
                  target.closest("button, a, input, select, [role='combobox'], [role='menuitem']")
                )
                  return;
                setPanelProduct(product);
                setPanelDuplicate(false);
                setPanelOpen(true);
              }}
              className="flex cursor-pointer gap-3 rounded-2xl border bg-card p-2.5"
            >
              <button
                type="button"
                onClick={() => {
                  setPanelProduct(product);
                  setPanelDuplicate(false);
                  setPanelOpen(true);
                }}
                className="size-20 shrink-0 overflow-hidden rounded-xl"
              >
                <ProductArt product={product} className="size-full" iconClass="size-6" />
              </button>
              <div className="grid min-w-0 flex-1 content-start gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setPanelProduct(product);
                    setPanelDuplicate(false);
                    setPanelOpen(true);
                  }}
                  className="line-clamp-2 text-start text-sm font-bold hover:underline"
                >
                  {product.name.ar}
                </button>
                <div className="flex flex-wrap items-center gap-1.5">
                  <ProductStatusBadge status={product.status} />
                  <span className="text-[10px] text-muted-foreground">
                    {app.categoryName(product.category)}
                  </span>
                </div>
                <PriceBlock product={product} currency="USD" />
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t("common.more")}
                  className="grid size-9 shrink-0 self-start place-items-center rounded-lg text-muted-foreground hover:bg-muted"
                >
                  <MoreHorizontal className="size-4" aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onSelect={() => {
                      setPanelProduct(product);
                      setPanelDuplicate(false);
                      setPanelOpen(true);
                    }}
                  >
                    <Pencil className="size-4" aria-hidden />
                    {t("common.edit")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => {
                      setPanelProduct(product);
                      setPanelDuplicate(true);
                      setPanelOpen(true);
                    }}
                  >
                    {t("adminProducts.duplicate")}
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={storefrontUrl(`/product/${product.slug}`)}>
                      {t("adminProducts.previewStore")}
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-danger"
                    onSelect={() => window.setTimeout(() => setDeleting(product), 0)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                    {t("common.delete")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </article>
          ))}
        </div>
      ) : (
        <>
          <div className="mt-3 hidden min-h-0 flex-1 overflow-auto rounded-2xl border bg-card md:block">
            <table className="admin-table sticky-head w-full min-w-[1180px] text-sm">
              <thead className="bg-surface-muted text-xs text-muted-foreground">
                <tr>
                  <th className="w-10 px-2 py-2">
                    <Checkbox
                      aria-label={t("common.all")}
                      checked={allSelected}
                      onCheckedChange={(checked) =>
                        setSelected(checked === true ? list.map((product) => product.id) : [])
                      }
                    />
                  </th>
                  {cols.image && (
                    <th className="w-16 px-2 py-2 text-start font-bold">
                      {t("adminProducts.colImage")}
                    </th>
                  )}
                  {cols.name && (
                    <th className="px-2 py-2 text-center font-bold">
                      {t("adminProducts.colName")}
                    </th>
                  )}
                  {cols.barcode && (
                    <th className="px-2 py-2 text-start font-bold">
                      {t("adminProducts.colBarcode")}
                    </th>
                  )}
                  {cols.category && (
                    <th className="px-2 py-2 text-start font-bold">{t("common.category")}</th>
                  )}
                  {cols.price && (
                    <th className="px-2 py-2 text-start font-bold">{t(COL_LABEL_KEYS.price)}</th>
                  )}
                  {cols.priceSyp && (
                    <th className="px-2 py-2 text-start font-bold">{t(COL_LABEL_KEYS.priceSyp)}</th>
                  )}
                  {cols.halfUsd && (
                    <th className="px-2 py-2 text-start font-bold">{t(COL_LABEL_KEYS.halfUsd)}</th>
                  )}
                  {cols.halfSyp && (
                    <th className="px-2 py-2 text-start font-bold">{t(COL_LABEL_KEYS.halfSyp)}</th>
                  )}
                  {cols.wholesaleUsd && (
                    <th className="px-2 py-2 text-start font-bold">
                      {t(COL_LABEL_KEYS.wholesaleUsd)}
                    </th>
                  )}
                  {cols.wholesaleSyp && (
                    <th className="px-2 py-2 text-start font-bold">
                      {t(COL_LABEL_KEYS.wholesaleSyp)}
                    </th>
                  )}
                  {cols.availability && (
                    <th className="px-2 py-2 text-start font-bold">
                      {t("adminProducts.colAvailability")}
                    </th>
                  )}
                  {cols.status && (
                    <th className="px-2 py-2 text-start font-bold">
                      {t("adminProducts.colStatus")}
                    </th>
                  )}
                  {cols.featured && (
                    <th className="px-2 py-2 text-center font-bold">
                      {t("adminProducts.colFeatured")}
                    </th>
                  )}
                  {cols.updated && (
                    <th className="px-2 py-2 text-start font-bold">
                      {t("adminProducts.colUpdated")}
                    </th>
                  )}
                  <th className="w-10 px-2 py-2">
                    <span className="sr-only">{t("common.actions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((product) => (
                  <ProductRow key={product.id} product={product} {...props} />
                ))}
              </tbody>
            </table>
          </div>

          <ProductMobileCard {...props} />
        </>
      )}
    </>
  );
}
