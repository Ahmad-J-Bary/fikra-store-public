import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";
import { convert, currencySymbol } from "@/shared/lib/format";
import { customerHasDiscount, customerPriceUsd, type Availability } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { EmptyState, Skeleton } from "@/shared/kit";
import { useSimulatedLoad } from "@/shared/lib/use-simulated-load";
import { useScrolled } from "@/shared/lib/use-scrolled";
import { ProductCard } from "@/modules/storefront/components/ProductCard";
import {
  FilterBar,
  FilterButton,
  FilterClearButton,
  FilterPopover,
  FilterPopoverContent,
  FilterRow,
  FilterSelect,
} from "@/shared/ui/filter-select";
import { PopoverTrigger } from "@/shared/ui/popover";
import { SelectItem } from "@/shared/ui/select";
import { Input } from "@/shared/ui/input";

type Sort = "newest" | "oldest" | "priceAsc" | "priceDesc" | "nameAsc" | "nameDesc";

const SORT_OPTIONS: { value: Sort; key: string }[] = [
  { value: "newest", key: "shop.sortNewest" },
  { value: "oldest", key: "shop.sortOldest" },
  { value: "priceAsc", key: "shop.sortPriceAsc" },
  { value: "priceDesc", key: "shop.sortPriceDesc" },
  { value: "nameAsc", key: "shop.sortNameAsc" },
  { value: "nameDesc", key: "shop.sortNameDesc" },
];

interface ShopSearch {
  cat?: string;
  q?: string;
  offers?: boolean;
  fresh?: boolean;
  featured?: boolean;
  sort?: Sort;
}

export const Route = createFileRoute("/_store/shop")({
  validateSearch: (search: Record<string, unknown>): ShopSearch => {
    const sort = search["sort"];
    return {
      ...(typeof search["cat"] === "string" && search["cat"] ? { cat: search["cat"] } : {}),
      ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {}),
      ...(search["offers"] === true || search["offers"] === "1" ? { offers: true } : {}),
      ...(search["fresh"] === true || search["fresh"] === "1" ? { fresh: true } : {}),
      ...(search["featured"] === true || search["featured"] === "1" ? { featured: true } : {}),
      ...(typeof sort === "string" && SORT_OPTIONS.some((option) => option.value === sort)
        ? { sort: sort as Sort }
        : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "تسوّق | متجر فكرة" },
      { name: "description", content: "تصفّح كل منتجات متجر فكرة، مع فلاتر القسم والتوفّر والسعر." },
    ],
  }),
  component: ShopPage,
});

const availabilityOptions: Availability[] = ["available", "limited", "soldout"];

function ShopPage() {
  const app = useApp();
  const { t } = app;
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const loading = useSimulatedLoad(430);
  const scrolled = useScrolled();

  const cat = search.cat ?? "";
  const discounted = Boolean(search.offers);
  const setCat = (value: string) =>
    void navigate({
      search: (prev) => {
        const next = { ...prev };
        if (value) next.cat = value;
        else delete next.cat;
        return next;
      },
    });

  const [availability, setAvailability] = useState<Availability | null>(null);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [draftMin, setDraftMin] = useState("");
  const [draftMax, setDraftMax] = useState("");
  const [priceOpen, setPriceOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState<Sort>(search.sort ?? "newest");
  const [limit, setLimit] = useState(12);

  // Counts in the filter menus cover all visible products, like the reference store.
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of app.activeProducts) {
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
    }
    return counts;
  }, [app.activeProducts]);

  const availabilityCounts = useMemo(() => {
    const counts: Record<Availability, number> = { available: 0, limited: 0, soldout: 0 };
    for (const product of app.activeProducts) counts[product.availability] += 1;
    return counts;
  }, [app.activeProducts]);

  const products = useMemo(() => {
    const minValue = min ? Number(min) : 0;
    const maxValue = max ? Number(max) : Number.POSITIVE_INFINITY;
    const list = app.activeProducts.filter((product) => {
      if (search.featured && !product.featured) return false;
      if (search.fresh && !product.isNew) return false;
      if ((search.offers || discounted) && !customerHasDiscount(product, app.customerTier)) {
        return false;
      }
      if (cat && product.category !== cat) return false;
      if (availability && product.availability !== availability) return false;
      const price = customerPriceUsd(product, app.customerTier);
      if (price == null) return false;
      const display = convert(price, app.currency);
      if (display < minValue || display > maxValue) return false;
      if (search.q) {
        const needle = search.q.toLowerCase();
        const hay = `${product.name.ar} ${product.name.ar} ${product.category}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    switch (sort) {
      case "oldest":
        return [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      case "priceAsc":
        return [...list].sort(
          (a, b) =>
            (customerPriceUsd(a, app.customerTier) ?? 0) -
            (customerPriceUsd(b, app.customerTier) ?? 0),
        );
      case "priceDesc":
        return [...list].sort(
          (a, b) =>
            (customerPriceUsd(b, app.customerTier) ?? 0) -
            (customerPriceUsd(a, app.customerTier) ?? 0),
        );
      case "nameAsc":
        return [...list].sort((a, b) => a.name.ar.localeCompare(b.name.ar, "ar"));
      case "nameDesc":
        return [...list].sort((a, b) => b.name.ar.localeCompare(a.name.ar, "ar"));
      default:
        return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
  }, [
    app.activeProducts,
    app.currency,
    app.customerTier,
    app.lang,
    availability,
    cat,
    discounted,
    max,
    min,
    search,
    sort,
  ]);

  // Offers is the page itself, not a filter the customer applied.
  const hasFilters = Boolean(
    cat || availability || min || max || search.featured || search.fresh || search.q,
  );

  const resetAll = () => {
    setAvailability(null);
    setMin("");
    setMax("");
    setDraftMin("");
    setDraftMax("");
    setSort("newest");
    void navigate({ search: (prev) => (prev.offers ? { offers: true } : {}) });
  };

  const applyPrice = () => {
    setMin(draftMin);
    setMax(draftMax);
    setPriceOpen(false);
  };

  const priceText =
    min || max ? `${min || "0"} — ${max || "∞"} ${currencySymbol(app.currency)}` : "";
  const priceLabel = priceText || t("shop.price");

  const pageTitle = discounted || search.offers ? t("shop.offersTitle") : t("shop.title");
  const activeFilterCount = [
    cat,
    availability,
    min || max ? "price" : "",
    sort !== "newest" ? "sort" : "",
  ].filter(Boolean).length;
  const filterPill = "h-10 rounded-full px-4 text-[13px] shadow-xs lg:h-10 lg:px-4";

  return (
    <div className="mx-auto max-w-7xl px-4 pt-4">
      {/* Pins under the storefront header while scrolling, and collapses the filters when unused. */}
      <div
        className={cn(
          "fikra-sticky-filters sticky top-16 z-30 -mx-4 bg-background/95 px-4 pt-1 backdrop-blur-sm md:top-18.5",
          scrolled && "border-b border-border/80 pb-2.5",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <h1 className="min-w-0 flex-1 truncate text-2xl font-black tracking-tight md:text-3xl">
            {pageTitle}
          </h1>
          {hasFilters && (
            <button
              type="button"
              onClick={resetAll}
              aria-label={t("shop.clearFilters")}
              title={t("shop.clearFilters")}
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40 lg:hidden"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            aria-controls="shop-filters"
            aria-label={t("shop.filtersTitle")}
            className={cn(
              "relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-border/70 bg-card text-foreground shadow-sm transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40",
              !scrolled && "lg:hidden",
              (filtersOpen || activeFilterCount > 0) &&
                "border-ring/40 bg-accent text-accent-foreground hover:bg-accent/85",
            )}
          >
            <SlidersHorizontal className="size-5" aria-hidden />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -end-1 grid size-5 place-items-center rounded-full bg-primary text-[10px] font-extrabold text-primary-foreground shadow-sm">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        <div
          className={cn(filtersOpen ? "block" : scrolled ? "hidden" : "max-lg:hidden")}
          onFocusCapture={() => setFiltersOpen(true)}
          onPointerDownCapture={() => setFiltersOpen(true)}
        >
          <FilterBar
            id="shop-filters"
            role="group"
            aria-label={t("shop.filtersTitle")}
            className="mt-3"
          >
            <FilterRow>
              <FilterSelect
                className={filterPill}
                value={cat}
                onValueChange={(value) => setCat(value === "all" ? "" : value)}
                placeholder={t("filters.category")}
                label={
                  cat
                    ? (app.storeCategories.find((category) => category.slug === cat)?.name.ar ??
                      t("filters.category"))
                    : t("filters.category")
                }
              >
                <SelectItem value="all">{t("shop.allCategories")}</SelectItem>
                {app.storeCategories.map((category) => (
                  <SelectItem key={category.slug} value={category.slug}>
                    {category.name.ar} ({categoryCounts.get(category.slug) ?? 0})
                  </SelectItem>
                ))}
              </FilterSelect>

              <FilterSelect
                className={filterPill}
                value={sort === "newest" ? "" : sort}
                onValueChange={(value) => setSort((value || "newest") as Sort)}
                placeholder={t("shop.sort")}
                label={
                  sort === "newest"
                    ? t("shop.sort")
                    : t(SORT_OPTIONS.find((option) => option.value === sort)?.key ?? "shop.sort")
                }
              >
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(option.key)}
                  </SelectItem>
                ))}
              </FilterSelect>

              <FilterSelect
                className={filterPill}
                value={availability ?? ""}
                onValueChange={(value) =>
                  setAvailability(value === "all" || !value ? null : (value as Availability))
                }
                placeholder={t("shop.availability")}
                label={availability ? t(`status.${availability}`) : t("shop.availability")}
              >
                <SelectItem value="all">{t("common.all")}</SelectItem>
                {availabilityOptions.map((option) => (
                  <SelectItem key={option} value={option}>
                    {t(`status.${option}`)} ({availabilityCounts[option]})
                  </SelectItem>
                ))}
              </FilterSelect>

              <FilterPopover
                open={priceOpen}
                onOpenChange={(open) => {
                  if (open) {
                    setDraftMin(min);
                    setDraftMax(max);
                  } else {
                    setMin(draftMin);
                    setMax(draftMax);
                  }
                  setPriceOpen(open);
                }}
              >
                <PopoverTrigger asChild>
                  <FilterButton
                    label={priceLabel}
                    active={Boolean(priceText)}
                    aria-label={t("shop.price")}
                    className={filterPill}
                  >
                    {priceText ? <span dir="ltr">{priceText}</span> : priceLabel}
                  </FilterButton>
                </PopoverTrigger>
                <FilterPopoverContent className="w-[max(16rem,var(--radix-popover-trigger-width))]">
                  <div className="grid gap-1 p-1">
                    <div className="flex items-center gap-1.5">
                      <Input
                        value={draftMin}
                        onChange={(event) => setDraftMin(event.target.value.replace(/[^\d.]/g, ""))}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") applyPrice();
                        }}
                        inputMode="decimal"
                        placeholder={t("shop.min")}
                        aria-label={t("shop.min")}
                        className="ltr-iso h-10 min-w-0 flex-1 rounded-xl bg-surface text-center"
                      />
                      <span className="text-muted-foreground" aria-hidden>
                        —
                      </span>
                      <Input
                        value={draftMax}
                        onChange={(event) => setDraftMax(event.target.value.replace(/[^\d.]/g, ""))}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") applyPrice();
                        }}
                        inputMode="decimal"
                        placeholder={t("shop.max")}
                        aria-label={t("shop.max")}
                        className="ltr-iso h-10 min-w-0 flex-1 rounded-xl bg-surface text-center"
                      />
                      <span className="shrink-0 text-xs font-bold text-muted-foreground">
                        {currencySymbol(app.currency)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={applyPrice}
                      className="flex min-h-10 w-full cursor-pointer items-center justify-center rounded-full bg-primary px-3 text-xs font-extrabold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40"
                    >
                      {t("shop.apply")}
                    </button>
                  </div>
                </FilterPopoverContent>
              </FilterPopover>
            </FilterRow>

            {hasFilters && (
              <FilterClearButton
                onClick={resetAll}
                className="h-10 rounded-full border-solid max-lg:hidden lg:h-10"
              >
                {t("shop.clear")}
              </FilterClearButton>
            )}
          </FilterBar>
        </div>
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-3xl" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            title={t("shop.emptyTitle")}
            body={t("shop.emptyBody")}
            action={
              <button
                type="button"
                onClick={() => (hasFilters ? resetAll() : void navigate({ search: {} }))}
                className="min-h-11 rounded-2xl bg-primary px-4 text-sm font-bold text-primary-foreground"
              >
                {hasFilters ? t("shop.clearAll") : t("store.shopAll")}
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-4">
              {products.slice(0, limit).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            {products.length > limit && (
              <div className="mt-6 grid justify-items-center">
                <button
                  type="button"
                  onClick={() => setLimit((value) => value + 12)}
                  className="min-h-11 rounded-2xl border bg-surface px-5 text-sm font-bold hover:bg-muted"
                >
                  {t("shop.loadMore")}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
