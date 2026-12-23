import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "@/shared/lib/app-state";
import { convert, currencySymbol } from "@/shared/lib/format";
import { customerHasDiscount, customerPriceUsd, type Availability } from "@/shared/lib/mock";
import { EmptyState, Skeleton } from "@/shared/kit";
import { useSimulatedLoad } from "@/shared/lib/use-simulated-load";
import { ProductCard } from "@/modules/storefront/components/ProductCard";
import {
  FilterButton,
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

  const hasFilters = Boolean(
    cat ||
    availability ||
    min ||
    max ||
    discounted ||
    search.offers ||
    search.featured ||
    search.fresh ||
    search.q,
  );

  const resetAll = () => {
    setAvailability(null);
    setMin("");
    setMax("");
    setDraftMin("");
    setDraftMax("");
    void navigate({ search: {} });
  };

  const applyPrice = () => {
    setMin(draftMin);
    setMax(draftMax);
    setPriceOpen(false);
  };

  const priceText =
    min || max ? `${min || "0"} — ${max || "∞"} ${currencySymbol(app.currency)}` : "";
  const priceLabel = priceText || t("shop.price");

  const title = search.offers
    ? t("shop.offersTitle")
    : search.fresh
      ? t("shop.newTitle")
      : search.featured
        ? t("shop.featuredTitle")
        : cat
          ? `${t("shop.categoryTitle")}: ${app.categoryName(cat)}`
          : search.q
            ? `${t("shop.resultsFor")} «${search.q}»`
            : t("shop.title");

  return (
    <div className="mx-auto max-w-7xl px-4 pt-5">
      <nav
        aria-label={t("content.home")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          {t("content.home")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="font-bold text-foreground">{t("store.catalog")}</span>
      </nav>

      <div className="mt-2 flex flex-wrap items-center gap-2.5">
        <h1 className="text-2xl font-black tracking-tight md:text-3xl">{title}</h1>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-muted-foreground">
          {products.length} {t("common.results")}
        </span>
      </div>

      <div
        role="group"
        aria-label={t("shop.filtersTitle")}
        className="mt-4 grid gap-2 lg:flex lg:flex-wrap lg:items-center"
      >
        <FilterRow>
          <FilterSelect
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
              <FilterButton label={priceLabel} aria-label={t("shop.price")}>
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
                    className="ltr-iso h-9 min-w-0 flex-1 rounded-md bg-surface text-center"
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
                    className="ltr-iso h-9 min-w-0 flex-1 rounded-md bg-surface text-center"
                  />
                  <span className="shrink-0 text-xs font-bold text-muted-foreground">
                    {currencySymbol(app.currency)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={applyPrice}
                  className="relative flex min-h-9 w-full cursor-default items-center justify-start rounded-sm py-1.5 pe-2 ps-8 text-start text-sm font-bold outline-hidden hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                >
                  {t("shop.apply")}
                </button>
              </div>
            </FilterPopoverContent>
          </FilterPopover>
        </FilterRow>

        {hasFilters && (
          <button
            type="button"
            onClick={resetAll}
            className="col-span-2 inline-flex min-h-11 w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border border-dashed bg-surface px-3 text-sm font-bold text-muted-foreground hover:bg-muted hover:text-foreground lg:col-span-1 lg:w-auto"
          >
            <X className="size-4" aria-hidden />
            {t("shop.clear")}
          </button>
        )}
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
                onClick={resetAll}
                className="min-h-11 rounded-2xl bg-primary px-4 text-sm font-bold text-primary-foreground"
              >
                {t("shop.clearAll")}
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
