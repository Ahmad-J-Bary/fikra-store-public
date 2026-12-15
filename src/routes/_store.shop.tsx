import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, ChevronLeft, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "@/lib/app-state";
import { convert } from "@/lib/format";
import { finalUsd, type Availability } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { EmptyState, Skeleton, useSimulatedLoad } from "@/components/kit";
import { ProductCard } from "@/components/store/ProductCard";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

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

const filterControl =
  "h-11 min-w-0 rounded-xl border bg-surface text-sm font-bold shadow-none";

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
      if ((search.offers || discounted) && !product.discount) return false;
      if (cat && product.category !== cat) return false;
      if (availability && product.availability !== availability) return false;
      const display = convert(finalUsd(product), app.currency);
      if (display < minValue || display > maxValue) return false;
      if (search.q) {
        const needle = search.q.toLowerCase();
        const hay = `${product.name.ar} ${product.name.en} ${product.category}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    switch (sort) {
      case "oldest":
        return [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      case "priceAsc":
        return [...list].sort((a, b) => finalUsd(a) - finalUsd(b));
      case "priceDesc":
        return [...list].sort((a, b) => finalUsd(b) - finalUsd(a));
      case "nameAsc":
        return [...list].sort((a, b) =>
          a.name[app.lang].localeCompare(b.name[app.lang], "ar"),
        );
      case "nameDesc":
        return [...list].sort((a, b) =>
          b.name[app.lang].localeCompare(a.name[app.lang], "ar"),
        );
      default:
        return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
  }, [
    app.activeProducts,
    app.currency,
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
    min || max ? `${min || "0"} — ${max || "∞"} ${app.currency}` : "";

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
        className="mt-4 grid grid-cols-2 items-center gap-2 lg:flex lg:flex-wrap"
      >
        <Select
          value={cat}
          onValueChange={(value) => setCat(value === "all" ? "" : value)}
        >
          <SelectTrigger
            className={cn(filterControl, "w-full lg:w-56")}
            aria-label={t("filters.category")}
          >
            <SelectValue placeholder={t("filters.category")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("shop.allCategories")}</SelectItem>
            {app.storeCategories.map((category) => (
              <SelectItem key={category.slug} value={category.slug}>
                {category.name[app.lang]} ({categoryCounts.get(category.slug) ?? 0})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={sort === "newest" ? "" : sort}
          onValueChange={(value) => setSort(value as Sort)}
        >
          <SelectTrigger
            className={cn(filterControl, "w-full lg:w-52")}
            aria-label={t("shop.sort")}
          >
            <SelectValue placeholder={t("shop.sort")} />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {t(option.key)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={availability ?? ""}
          onValueChange={(value) =>
            setAvailability(value === "all" ? null : (value as Availability))
          }
        >
          <SelectTrigger
            className={cn(filterControl, "w-full lg:w-48")}
            aria-label={t("shop.availability")}
          >
            <SelectValue placeholder={t("shop.availability")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            {availabilityOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {t(`status.${option}`)} ({availabilityCounts[option]})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Popover
          open={priceOpen}
          onOpenChange={(open) => {
            if (open) {
              setDraftMin(min);
              setDraftMax(max);
            }
            setPriceOpen(open);
          }}
        >
          <PopoverTrigger
            className={cn(
              filterControl,
              "inline-flex w-full items-center justify-between gap-2 px-3 hover:bg-muted lg:w-auto",
              (min || max) && "border-ring",
            )}
            aria-label={t("shop.price")}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
              <span className="shrink-0">{t("shop.price")}</span>
              {priceText && (
                <span dir="ltr" className="truncate text-xs font-normal text-muted-foreground">
                  {priceText}
                </span>
              )}
            </span>
            <ChevronDown className="size-4 shrink-0 opacity-50" aria-hidden />
          </PopoverTrigger>
          <PopoverContent align="start" className="w-72 rounded-2xl p-3">
            <p className="mb-2 text-sm font-black">{t("shop.price")}</p>
            <div className="flex items-center gap-1.5">
              <Input
                value={draftMin}
                onChange={(event) =>
                  setDraftMin(event.target.value.replace(/[^\d.]/g, ""))
                }
                inputMode="decimal"
                placeholder={t("shop.min")}
                aria-label={t("shop.min")}
                className="ltr-iso h-11 rounded-xl bg-surface text-center"
              />
              <span className="text-muted-foreground" aria-hidden>
                —
              </span>
              <Input
                value={draftMax}
                onChange={(event) =>
                  setDraftMax(event.target.value.replace(/[^\d.]/g, ""))
                }
                inputMode="decimal"
                placeholder={t("shop.max")}
                aria-label={t("shop.max")}
                className="ltr-iso h-11 rounded-xl bg-surface text-center"
              />
              <span className="text-xs font-bold text-muted-foreground">{app.currency}</span>
            </div>
            <button
              type="button"
              onClick={applyPrice}
              className="mt-2.5 min-h-11 w-full rounded-xl bg-primary text-sm font-extrabold text-primary-foreground"
            >
              {t("shop.apply")}
            </button>
          </PopoverContent>
        </Popover>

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
