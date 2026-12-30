// @ts-nocheck
import {
  FileDown,
  FileSpreadsheet,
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
import { useState } from "react";
import { finalUsd, type Availability, type Product, type ProductStatus } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  FilterButton,
  FilterMenuItem,
  FilterPopover,
  FilterPopoverContent,
  FilterRow,
  FilterSelect,
} from "@/shared/ui/filter-select";
import { PopoverTrigger } from "@/shared/ui/popover";
import { SelectItem } from "@/shared/ui/select";
import {
  matchesTier,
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

export function ProductsActions(props: Record<string, any>) {
  const {
    onExportExcel,
    panelOpen,
    setCsvOpen,
    setPdfOpen,
    setPanelOpen,
    setPanelProduct,
    setPanelDuplicate,
    t,
  } = props;
  return (
    <>
      <div className="flex shrink-0 flex-nowrap items-center gap-1 lg:flex-wrap lg:gap-2">
        <div className="hidden items-center gap-2 lg:flex">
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
            onClick={onExportExcel}
            className="h-11 rounded-xl bg-surface shadow-none"
          >
            <FileSpreadsheet className="size-4" aria-hidden />
            {t("adminProducts.exportExcel")}
          </Button>
          <Button
            variant="outline"
            onClick={() => setPdfOpen(true)}
            className="h-11 rounded-xl bg-surface shadow-none"
          >
            <FileDown className="size-4" aria-hidden />
            {t("adminProducts.exportPdf")}
          </Button>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              aria-label={t("adminProducts.moreActions")}
              className="size-11 rounded-xl bg-surface p-0 shadow-none lg:hidden"
            >
              <MoreHorizontal className="size-4" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            <DropdownMenuItem onSelect={onExportExcel}>
              <FileSpreadsheet className="size-4" aria-hidden />
              {t("adminProducts.exportExcel")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setCsvOpen(true)}>
              <FileUp className="size-4" aria-hidden />
              {t("adminProducts.import")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setPdfOpen(true)}>
              <FileDown className="size-4" aria-hidden />
              {t("adminProducts.exportPdf")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          onClick={() => {
            setPanelProduct(null);
            setPanelDuplicate(false);
            setPanelOpen(true);
          }}
          aria-expanded={panelOpen}
          className="h-11 max-md:hidden rounded-xl font-extrabold"
        >
          <Plus className="size-4" aria-hidden />
          {t("adminProducts.add")}
        </Button>
      </div>
    </>
  );
}

export function ProductsToolbar(props: Record<string, any>) {
  const {
    app,
    availability,
    categoryFilter,
    featuredFilter,
    cols,
    dense,
    setAvailability,
    setCategoryFilter,
    setFeaturedFilter,
    setCols,
    lockedCols,
    setDense,
    setStatusFilter,
    setTierFilter,
    setView,
    statusFilter,
    t,
    tierFilter,
    view,
  } = props;
  const categories = [...app.categories].sort(
    (a, b) => a.order - b.order || a.name.ar.localeCompare(b.name.ar, "ar"),
  );
  const statusLabel =
    statusFilter === "all"
      ? t("common.status")
      : t(`status.${statusFilter === "unpublished" ? "draft" : statusFilter}`);
  const categoryLabel =
    categoryFilter === "all"
      ? t("filters.category")
      : (categories.find((category) => category.slug === categoryFilter)?.name.ar ??
        t("filters.category"));
  const availabilityLabel =
    availability === "all" ? t("adminProducts.colAvailability") : t(`status.${availability}`);
  const tierLabel =
    tierFilter === "all"
      ? t("adminProducts.priceTier")
      : t(TIER_FILTERS.find((item) => item.value === tierFilter)?.key ?? "adminProducts.priceTier");
  const featuredLabel =
    featuredFilter === "featured"
      ? t("adminProducts.featuredOnly")
      : featuredFilter === "plain"
        ? t("adminProducts.featuredOff")
        : t("adminProducts.featuredFilter");
  // Mobile and desktop each mount this toolbar; a shared open flag makes the two popovers close each other.
  const [colsOpen, setColsOpen] = useState(false);
  return (
    <>
      <>
        {/* On a phone, two filters share a row. A long label shrinks and can take width from its pair. */}
        <FilterRow>
          <FilterSelect
            value={statusFilter === "all" ? "" : statusFilter}
            onValueChange={(value) => setStatusFilter((value || "all") as ProductStatus | "all")}
            label={statusLabel}
            placeholder={t("common.status")}
          >
            <SelectItem value="all">{t("adminProducts.statusAll")}</SelectItem>
            <SelectItem value="active">{t("status.active")}</SelectItem>
            <SelectItem value="draft">{t("status.draft")}</SelectItem>
          </FilterSelect>
          <FilterSelect
            value={categoryFilter === "all" ? "" : categoryFilter}
            onValueChange={(value) => setCategoryFilter(value || "all")}
            label={categoryLabel}
            placeholder={t("filters.category")}
          >
            <SelectItem value="all">{t("adminProducts.categoryAll")}</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.slug} value={category.slug}>
                {category.name.ar}
              </SelectItem>
            ))}
          </FilterSelect>
          <FilterSelect
            value={availability === "all" ? "" : availability}
            onValueChange={(value) => setAvailability((value || "all") as Availability | "all")}
            label={availabilityLabel}
            placeholder={t("adminProducts.colAvailability")}
          >
            <SelectItem value="all">{t("adminProducts.availabilityAll")}</SelectItem>
            {(["available", "limited", "soldout"] as Availability[]).map((value) => (
              <SelectItem key={value} value={value}>
                {t(`status.${value}`)}
              </SelectItem>
            ))}
          </FilterSelect>
          <FilterSelect
            value={tierFilter === "all" ? "" : tierFilter}
            onValueChange={(value) => setTierFilter((value || "all") as TierFilter)}
            label={tierLabel}
            placeholder={t("adminProducts.priceTier")}
          >
            {TIER_FILTERS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {t(item.key)}
              </SelectItem>
            ))}
          </FilterSelect>
          <FilterSelect
            value={featuredFilter === "all" ? "" : featuredFilter}
            onValueChange={(value) =>
              setFeaturedFilter((value || "all") as "all" | "featured" | "plain")
            }
            label={featuredLabel}
            placeholder={t("adminProducts.featuredFilter")}
            className="max-lg:w-full max-lg:min-w-full max-lg:flex-[1_1_100%]"
          >
            <SelectItem value="all">{t("adminProducts.featuredAll")}</SelectItem>
            <SelectItem value="featured">{t("adminProducts.featuredOnly")}</SelectItem>
            <SelectItem value="plain">{t("adminProducts.featuredOff")}</SelectItem>
          </FilterSelect>
          <FilterPopover open={colsOpen} onOpenChange={setColsOpen}>
            <PopoverTrigger asChild>
              <FilterButton
                label={t("adminProducts.columns")}
                aria-label={t("adminProducts.columns")}
                className="max-lg:hidden"
              />
            </PopoverTrigger>
            <FilterPopoverContent>
              <div role="menu" aria-label={t("adminProducts.columns")}>
                {TABLE_COLS.map((key) => (
                  <FilterMenuItem
                    key={key}
                    checked={cols[key] === true}
                    disabled={lockedCols?.[key] === true}
                    onSelect={() => setCols((prev) => ({ ...prev, [key]: prev[key] !== true }))}
                  >
                    {t(COL_LABEL_KEYS[key])}
                  </FilterMenuItem>
                ))}
                <div className="-mx-1 my-1 h-px bg-muted" role="separator" />
                <FilterMenuItem checked={!dense} onSelect={() => setDense(false)}>
                  {t("adminProducts.density")}: M
                </FilterMenuItem>
                <FilterMenuItem checked={dense} onSelect={() => setDense(true)}>
                  {t("adminProducts.density")}: S
                </FilterMenuItem>
              </div>
            </FilterPopoverContent>
          </FilterPopover>
        </FilterRow>

        <div
          className="hidden w-auto items-center justify-center rounded-xl border bg-surface p-0.5 lg:inline-flex"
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
      </>
    </>
  );
}
