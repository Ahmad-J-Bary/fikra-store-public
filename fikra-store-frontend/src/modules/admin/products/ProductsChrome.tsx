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
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { finalUsd, type Availability, type Product, type ProductStatus } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { AdminSearch } from "@/modules/admin/AdminToolbar";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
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
  const { panelOpen, setCsvOpen, setPdfOpen, setPanelOpen, setPanelProduct, setPanelDuplicate, t } =
    props;
  return (
    <>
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
    </>
  );
}

const filterTrigger =
  "h-11 min-w-0 basis-0 rounded-xl border bg-surface px-2 text-xs font-bold shadow-none max-lg:[flex:var(--filter-grow,1)_1_0%] lg:w-auto lg:shrink-0 lg:basis-auto lg:px-3 [&>span]:min-w-0 [&>span]:flex-1 [&>span]:overflow-hidden [&>span]:whitespace-nowrap lg:[&>span]:overflow-visible";

/** Two filters share a row on a phone. From lg they join the toolbar row. */
function FilterPair({ children }: { children: ReactNode }) {
  return <div className="flex w-full min-w-0 gap-2 lg:contents">{children}</div>;
}

function useFitFilterLabel(label: string) {
  const ref = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const trigger = ref.current;
    if (!trigger) return;
    const span = trigger.querySelector("span");
    if (!(span instanceof HTMLElement)) return;
    const fit = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) {
        span.style.fontSize = "";
        return;
      }
      let size = 12;
      span.style.fontSize = `${size}px`;
      while (size > 8 && span.scrollWidth > span.clientWidth + 1) {
        size -= 0.5;
        span.style.fontSize = `${size}px`;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(trigger);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [label]);
  return ref;
}

function FilterSelect({
  value,
  onValueChange,
  label,
  ariaLabel,
  children,
}: {
  value: string;
  onValueChange: (value: string) => void;
  label: string;
  ariaLabel: string;
  children: ReactNode;
}) {
  const ref = useFitFilterLabel(label);
  const style = { "--filter-grow": Math.max([...label].length, 4) } as CSSProperties;
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger ref={ref} className={filterTrigger} style={style} aria-label={ariaLabel}>
        <SelectValue placeholder={ariaLabel} />
      </SelectTrigger>
      <SelectContent>{children}</SelectContent>
    </Select>
  );
}

export function ProductsToolbar(props: Record<string, any>) {
  const {
    app,
    availability,
    categoryFilter,
    featuredFilter,
    cols,
    colsOpen,
    dense,
    q,
    setAvailability,
    setCategoryFilter,
    setFeaturedFilter,
    setCols,
    setColsOpen,
    lockedCols,
    setDense,
    setQ,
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
  return (
    <>
      <>
        <div className="w-full min-w-0 lg:w-auto lg:flex-1">
          <AdminSearch value={q} onChange={setQ} placeholder={t("adminProducts.search")} />
        </div>

        {/* On a phone, two filters share a row. A long label shrinks and can take width from its pair. */}
        <div className="grid w-full gap-2 lg:contents">
          <FilterPair>
            <FilterSelect
              value={statusFilter === "all" ? "" : statusFilter}
              onValueChange={(value) => setStatusFilter(value as ProductStatus | "all")}
              label={statusLabel}
              ariaLabel={t("common.status")}
            >
              <SelectItem value="all">{t("adminProducts.statusAll")}</SelectItem>
              <SelectItem value="active">{t("status.active")}</SelectItem>
              <SelectItem value="draft">{t("status.draft")}</SelectItem>
            </FilterSelect>
            <FilterSelect
              value={categoryFilter === "all" ? "" : categoryFilter}
              onValueChange={setCategoryFilter}
              label={categoryLabel}
              ariaLabel={t("filters.category")}
            >
              <SelectItem value="all">{t("adminProducts.categoryAll")}</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.slug} value={category.slug}>
                  {category.name.ar}
                </SelectItem>
              ))}
            </FilterSelect>
          </FilterPair>
          <FilterPair>
            <FilterSelect
              value={availability === "all" ? "" : availability}
              onValueChange={(value) => setAvailability(value as Availability | "all")}
              label={availabilityLabel}
              ariaLabel={t("adminProducts.colAvailability")}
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
              onValueChange={(value) => setTierFilter(value as TierFilter)}
              label={tierLabel}
              ariaLabel={t("adminProducts.priceTier")}
            >
              {TIER_FILTERS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {t(item.key)}
                </SelectItem>
              ))}
            </FilterSelect>
          </FilterPair>
          <FilterPair>
            <FilterSelect
              value={featuredFilter === "all" ? "" : featuredFilter}
              onValueChange={(value) => setFeaturedFilter(value as "all" | "featured" | "plain")}
              label={featuredLabel}
              ariaLabel={t("adminProducts.featuredFilter")}
            >
              <SelectItem value="all">{t("adminProducts.featuredAll")}</SelectItem>
              <SelectItem value="featured">{t("adminProducts.featuredOnly")}</SelectItem>
              <SelectItem value="plain">{t("adminProducts.featuredOff")}</SelectItem>
            </FilterSelect>
            <Popover open={colsOpen} onOpenChange={setColsOpen}>
              <PopoverTrigger className="inline-flex min-h-11 min-w-0 basis-0 flex-1 items-center justify-center gap-1.5 rounded-xl border bg-surface px-3 text-xs font-bold hover:bg-muted lg:w-auto lg:flex-none">
                {t("adminProducts.columns")}
                <ChevronDown className="size-4" aria-hidden />
              </PopoverTrigger>
              <PopoverContent align="end" className="w-60">
                <div className="grid gap-1">
                  {TABLE_COLS.map((key) => (
                    <label key={key} className="flex min-h-9 items-center gap-2 text-xs font-bold">
                      <Checkbox
                        checked={cols[key] === true}
                        disabled={lockedCols?.[key] === true}
                        onCheckedChange={(checked) =>
                          setCols((prev) => ({ ...prev, [key]: checked === true }))
                        }
                      />
                      {t(COL_LABEL_KEYS[key])}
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
          </FilterPair>

          <div
            className="inline-flex w-auto items-center justify-center rounded-xl border bg-surface p-0.5"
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
    </>
  );
}
