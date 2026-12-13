import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "@/lib/app-state";
import { convert } from "@/lib/format";
import { discountPct, finalUsd, type Availability } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { EmptyState, Skeleton, useSimulatedLoad } from "@/components/kit";
import { ProductCard } from "@/components/store/ProductCard";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

type Sort = "newest" | "priceAsc" | "priceDesc" | "discount";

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
      ...(typeof sort === "string" && ["newest", "priceAsc", "priceDesc", "discount"].includes(sort)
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

function FiltersPanel({
  cat,
  setCat,
  availability,
  setAvailability,
  discounted,
  setDiscounted,
  featured,
  fresh,
  setCollection,
  min,
  max,
  setMin,
  setMax,
  reset,
}: {
  cat: string;
  setCat: (value: string) => void;
  availability: Availability | null;
  setAvailability: (value: Availability | null) => void;
  discounted: boolean;
  setDiscounted: (value: boolean) => void;
  featured: boolean;
  fresh: boolean;
  setCollection: (key: "featured" | "fresh", value: boolean) => void;
  min: string;
  max: string;
  setMin: (value: string) => void;
  setMax: (value: string) => void;
  reset: () => void;
}) {
  const app = useApp();
  const { t } = app;
  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <span className="text-sm font-bold">{t("common.category")}</span>
        <Select
          value={cat || "all"}
          onValueChange={(value) => setCat(value === "all" ? "" : value)}
        >
          <SelectTrigger className="h-11">
            <SelectValue placeholder={t("common.all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            {app.storeCategories.map((category) => (
              <SelectItem key={category.slug} value={category.slug}>
                {category.name[app.lang]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-1.5">
        <span className="text-sm font-bold">{t("shop.collections")}</span>
        <div className="grid gap-1.5">
          {[
            { key: "offers" as const, label: t("store.offers"), active: discounted },
            { key: "featured" as const, label: t("home.featured"), active: featured },
            { key: "fresh" as const, label: t("home.newTitle"), active: fresh },
          ].map(({ key, label, active }) => (
            <button
              key={key}
              type="button"
              onClick={() =>
                key === "offers" ? setDiscounted(!active) : setCollection(key, !active)
              }
              aria-pressed={active}
              className={cn(
                "min-h-10 rounded-xl border px-3 text-start text-xs font-bold",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-surface hover:bg-muted",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-1.5">
        <span className="text-sm font-bold">{t("shop.availability")}</span>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setAvailability(null)}
            aria-pressed={availability === null}
            className={cn(
              "min-h-10 rounded-xl border px-2 text-xs font-bold",
              availability === null
                ? "bg-primary text-primary-foreground"
                : "bg-surface hover:bg-muted",
            )}
          >
            {t("common.all")}
          </button>
          {availabilityOptions.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setAvailability(availability === option ? null : option)}
              aria-pressed={availability === option}
              className={cn(
                "min-h-10 rounded-xl border px-2 text-xs font-bold",
                availability === option
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface hover:bg-muted",
              )}
            >
              {t(`status.${option}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-1.5">
        <span className="text-sm font-bold">
          {t("shop.priceRange")}{" "}
          <span className="text-xs font-normal text-muted-foreground">({app.currency})</span>
        </span>
        <div className="flex items-center gap-2">
          <Input
            value={min}
            onChange={(event) => setMin(event.target.value.replace(/[^\d.]/g, ""))}
            inputMode="decimal"
            placeholder={t("shop.min")}
            aria-label={t("shop.min")}
            className="ltr-iso h-11"
          />
          <Input
            value={max}
            onChange={(event) => setMax(event.target.value.replace(/[^\d.]/g, ""))}
            inputMode="decimal"
            placeholder={t("shop.max")}
            aria-label={t("shop.max")}
            className="ltr-iso h-11"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={reset}
        className="min-h-11 rounded-xl border text-sm font-bold text-muted-foreground hover:bg-muted"
      >
        {t("shop.clearAll")}
      </button>
    </div>
  );
}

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
  const setDiscounted = (value: boolean) =>
    void navigate({
      search: (prev) => {
        const next = { ...prev };
        if (value) next.offers = true;
        else delete next.offers;
        return next;
      },
    });
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sort, setSort] = useState<Sort>(search.sort ?? "newest");
  const [sheet, setSheet] = useState(false);
  const [limit, setLimit] = useState(12);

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
      case "priceAsc":
        return [...list].sort((a, b) => finalUsd(a) - finalUsd(b));
      case "priceDesc":
        return [...list].sort((a, b) => finalUsd(b) - finalUsd(a));
      case "discount":
        return [...list].sort((a, b) => discountPct(b) - discountPct(a));
      default:
        return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
  }, [app.activeProducts, app.currency, availability, cat, discounted, max, min, search, sort]);

  const setCollection = (key: "featured" | "fresh", value: boolean) =>
    void navigate({
      search: (prev) => {
        const next = { ...prev };
        if (value) next[key] = true;
        else delete next[key];
        return next;
      },
    });

  const activeChips = [
    cat ? { key: "cat", label: app.categoryName(cat) } : null,
    availability ? { key: "availability", label: app.t(`status.${availability}`) } : null,
    discounted || search.offers ? { key: "discounted", label: t("store.offers") } : null,
    search.featured ? { key: "featured", label: t("store.featured") } : null,
    search.fresh ? { key: "fresh", label: t("store.newArrivals") } : null,
    search.q ? { key: "q", label: `«${search.q}»` } : null,
  ].filter((chip): chip is { key: string; label: string } => chip !== null);

  const resetAll = () => {
    setAvailability(null);
    setMin("");
    setMax("");
    void navigate({ search: {} });
  };

  const removeChip = (key: string) => {
    if (key === "cat") setCat("");
    if (key === "availability") setAvailability(null);
    if (key === "discounted") setDiscounted(false);

    if (key === "featured" || key === "fresh" || key === "q") {
      void navigate({ search: { ...search, [key]: undefined } });
    }
  };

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

  const filterProps = {
    cat,
    setCat,
    availability,
    setAvailability,
    discounted,
    setDiscounted,
    featured: Boolean(search.featured),
    fresh: Boolean(search.fresh),
    setCollection,
    min,
    max,
    setMin,
    setMax,
    reset: resetAll,
  };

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

      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight md:text-3xl">{title}</h1>
          <p className="text-sm text-muted-foreground">
            {products.length} {t("common.results")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={sort} onValueChange={(value) => setSort(value as Sort)}>
            <SelectTrigger className="h-11 w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">{t("shop.sortNewest")}</SelectItem>
              <SelectItem value="priceAsc">{t("shop.sortPriceAsc")}</SelectItem>
              <SelectItem value="priceDesc">{t("shop.sortPriceDesc")}</SelectItem>
              <SelectItem value="discount">{t("shop.sortDiscount")}</SelectItem>
            </SelectContent>
          </Select>
          <button
            type="button"
            onClick={() => setSheet(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border bg-surface px-3 text-sm font-bold lg:hidden"
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            {t("common.filters")}
          </button>
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => removeChip(chip.key)}
              className="inline-flex min-h-8 items-center gap-1 rounded-full bg-secondary px-3 text-xs font-bold"
            >
              {chip.label}
              <X className="size-3.5" aria-hidden />
            </button>
          ))}
          <button
            type="button"
            onClick={resetAll}
            className="min-h-8 px-2 text-xs font-bold text-primary underline-offset-4 hover:underline"
          >
            {t("shop.clearAll")}
          </button>
        </div>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-3xl border bg-card p-4">
            <p className="mb-3 font-black">{t("shop.filtersTitle")}</p>
            <FiltersPanel {...filterProps} />
          </div>
        </aside>

        <div>
          {loading ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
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
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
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

      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent
          side={app.isRtl ? "right" : "left"}
          className="flex w-[92%] max-w-sm flex-col"
        >
          <SheetHeader>
            <SheetTitle>{t("shop.filtersTitle")}</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-4">
            <FiltersPanel {...filterProps} />
          </div>
          <div className="border-t p-3">
            <button
              type="button"
              onClick={() => setSheet(false)}
              className="min-h-12 w-full rounded-2xl bg-primary font-extrabold text-primary-foreground"
            >
              {t("shop.showResults")} ({products.length})
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
