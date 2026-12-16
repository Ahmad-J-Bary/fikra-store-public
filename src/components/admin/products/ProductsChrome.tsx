// @ts-nocheck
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
import { finalUsd, type Availability, type Product, type ProductStatus } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { AdminSearch } from "@/components/admin/AdminToolbar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { matchesTier, NO_CATEGORY, DEFAULT_COLS, TABLE_COLS, TIER_FILTERS, EXPORT_COLS, DEFAULT_EXPORT_COLS, type ColKey, type TierFilter, type ExportCol } from "@/components/admin/products/products-shared";

export function ProductsActions(props: Record<string, any>) {
  const { panelOpen, setCsvOpen, setPdfOpen, setPanelOpen, setPanelProduct, setPanelDuplicate, t } = props;
  return (<>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setCsvOpen(true)}
            className="h-11 rounded-xl bg-surface shadow-none"
          >
            <FileUp className="size-4" aria-hidden />
            {t("adminProducts.import")}
          </Button>
          <Button
            variant="outline"
            onClick={() => setPdfOpen(true)}
            className="h-11 rounded-xl bg-surface shadow-none"
          >
            <FileDown className="size-4" aria-hidden />
            {t("adminProducts.exportPdf")}
          </Button>
          <Button
            onClick={() => {
              setPanelProduct(null);
              setPanelDuplicate(false);
              setPanelOpen(true);
            }}
            aria-expanded={panelOpen}
            className="h-11 rounded-xl font-extrabold"
          >
            <Plus className="size-4" aria-hidden />
            {t("adminProducts.add")}
          </Button>
        </div>
  </>);
}

export function ProductsToolbar(props: Record<string, any>) {
  const { app, availability, categoryFilter, cols, colsOpen, dense, q, setAvailability, setCategoryFilter, setCols, setColsOpen, setDense, setQ, setStatusFilter, setTierFilter, setView, statusFilter, t, tierFilter, view } = props;
  return (<>
        <>
          <div className="w-full min-w-0 lg:w-auto lg:flex-1">
            <AdminSearch value={q} onChange={setQ} placeholder={t("adminProducts.search")} />
          </div>

          {/* Two filters per row on mobile and tablet; one toolbar row from lg. */}
          <div className="grid w-full grid-cols-2 gap-2 lg:contents">
            <Select
              value={statusFilter === "all" ? "" : statusFilter}
              onValueChange={(value) => setStatusFilter(value as ProductStatus | "all")}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface lg:w-32 xl:w-36"
                aria-label={t("common.status")}
              >
                <SelectValue placeholder={t("common.status")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("adminProducts.statusAll")}</SelectItem>
                <SelectItem value="active">{t("status.active")}</SelectItem>
                <SelectItem value="unpublished">{t("status.unpublished")}</SelectItem>
                <SelectItem value="draft">{t("status.draft")}</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={categoryFilter === "all" ? "" : categoryFilter}
              onValueChange={setCategoryFilter}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface lg:w-32 xl:w-36"
                aria-label={t("filters.category")}
              >
                <SelectValue placeholder={t("filters.category")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("adminProducts.categoryAll")}</SelectItem>
                {app.categories.map((category) => (
                  <SelectItem key={category.slug} value={category.slug}>
                    {category.name[app.lang]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={availability === "all" ? "" : availability}
              onValueChange={(value) => setAvailability(value as Availability | "all")}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface lg:w-32 xl:w-36"
                aria-label={t("adminProducts.colAvailability")}
              >
                <SelectValue placeholder={t("adminProducts.colAvailability")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("adminProducts.availabilityAll")}</SelectItem>
                {(["available", "limited", "soldout"] as Availability[]).map((value) => (
                  <SelectItem key={value} value={value}>
                    {t(`status.${value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={tierFilter === "all" ? "" : tierFilter}
              onValueChange={(value) => setTierFilter(value as TierFilter)}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface lg:w-36 xl:w-44"
                aria-label={t("adminProducts.priceTier")}
              >
                <SelectValue placeholder={t("adminProducts.priceTier")} />
              </SelectTrigger>
              <SelectContent>
                {TIER_FILTERS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {t(item.key)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Popover open={colsOpen} onOpenChange={setColsOpen}>
              <PopoverTrigger className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border bg-surface px-3 text-sm font-bold hover:bg-muted lg:w-auto">
                {t("adminProducts.columns")}
                <ChevronDown className="size-4" aria-hidden />
              </PopoverTrigger>
              <PopoverContent align="end" className="w-52">
                <div className="grid gap-1">
                  {TABLE_COLS.map((key) => (
                    <label key={key} className="flex min-h-9 items-center gap-2 text-xs font-bold">
                      <Checkbox
                        checked={cols[key]}
                        onCheckedChange={(checked) =>
                          setCols((prev) => ({ ...prev, [key]: checked === true }))
                        }
                      />
                      {key === "image"
                        ? t("adminProducts.colImage")
                        : key === "name"
                          ? t("adminProducts.colName")
                          : key === "category"
                            ? t("common.category")
                            : key === "barcode"
                              ? t("adminProducts.colBarcode")
                              : key === "price"
                                ? t("adminProducts.colPrice")
                                : key === "availability"
                                  ? t("adminProducts.colAvailability")
                                  : key === "status"
                                    ? t("adminProducts.colStatus")
                                    : key === "featured"
                                      ? t("adminProducts.colFeatured")
                                      : t("adminProducts.colUpdated")}
                    </label>
                  ))}
                  <button
                    type="button"
                    onClick={() => setDense((value) => !value)}
                    aria-pressed={dense}
                    className="mt-1 min-h-9 rounded-lg border px-2 text-[11px] font-bold hover:bg-muted"
                  >
                    {t("adminProducts.density")}: {dense ? "S" : "M"}
                  </button>
                </div>
              </PopoverContent>
            </Popover>

            <div
              className="inline-flex w-full items-center justify-center rounded-xl border bg-surface p-0.5 lg:w-auto"
              role="group"
              aria-label={t("adminProducts.viewTable")}
            >
              <button
                type="button"
                onClick={() => setView("table")}
                aria-pressed={view === "table"}
                aria-label={t("adminProducts.viewTable")}
                className={cn(
                  "grid size-9 place-items-center rounded-lg",
                  view === "table" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                <List className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-pressed={view === "grid"}
                aria-label={t("adminProducts.viewGrid")}
                className={cn(
                  "grid size-9 place-items-center rounded-lg",
                  view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                <LayoutGrid className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        </>
  </>);
}
