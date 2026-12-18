import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, Clock, MessageCircle, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/shared/lib/app-state";
import { normalizeArabic } from "@/shared/lib/text";
import { waLink } from "@/shared/lib/format";
import { EmptyState, Skeleton } from "@/shared/kit";
import { useSimulatedLoad } from "@/shared/lib/use-simulated-load";
import { ProductCard } from "@/modules/storefront/components/ProductCard";
import { categoryIcon } from "@/modules/storefront/components/categories";

export const Route = createFileRoute("/_store/search")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = search["q"];
    return typeof q === "string" && q.trim() ? { q: q.trim() } : {};
  },
  head: () => ({ meta: [{ title: "بحث | متجر فكرة" }] }),
  component: SearchPage,
});

const RECENT_KEY = "fikra-recent-searches";

function readRecent(): string[] {
  try {
    const raw = typeof window === "undefined" ? null : window.localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const navigate = useNavigate();
  const app = useApp();
  const { t } = app;
  const loading = useSimulatedLoad(380);
  const [term, setTerm] = useState(q);
  const [recent, setRecent] = useState<string[]>(readRecent);

  useEffect(() => setTerm(q), [q]);

  useEffect(() => {
    if (!q) return;
    setRecent((prev) => {
      const next = [q, ...prev.filter((item) => item !== q)].slice(0, 6);
      try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, [q]);

  const needle = normalizeArabic(q);
  const suggestions = useMemo(() => {
    if (normalizeArabic(term).length < 1) return { products: [], categories: [] };
    const normalizedTerm = normalizeArabic(term);
    return {
      products: app.activeProducts
        .filter((product) =>
          normalizeArabic(`${product.name.ar} ${product.name.ar}`).includes(normalizedTerm),
        )
        .slice(0, 6),
      categories: app.storeCategories
        .filter((category) =>
          normalizeArabic(`${category.name.ar} ${category.name.ar}`).includes(normalizedTerm),
        )
        .slice(0, 4),
    };
  }, [app.activeProducts, app.storeCategories, term]);

  const results = useMemo(
    () =>
      needle
        ? app.activeProducts.filter((product) =>
            normalizeArabic(
              `${product.name.ar} ${product.name.ar} ${product.description.ar}`,
            ).includes(needle),
          )
        : [],
    [app.activeProducts, needle],
  );

  const submit = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    void navigate({ to: "/search", search: { q: trimmed } });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pt-5">
      <nav
        aria-label={t("content.home")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          {t("content.home")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="font-bold text-foreground">{t("search.title")}</span>
      </nav>

      <form
        role="search"
        className="mt-3"
        onSubmit={(event) => {
          event.preventDefault();
          submit(term);
        }}
      >
        <label className="relative block" htmlFor="search-page-input">
          <span className="sr-only">{t("common.search")}</span>
          <Search
            className="pointer-events-none absolute inset-s-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            id="search-page-input"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder={t("search.hint")}
            className="h-13 w-full rounded-2xl border bg-surface ps-12 pe-12 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
          />
          {term && (
            <button
              type="button"
              onClick={() => setTerm("")}
              aria-label={t("common.close")}
              className="absolute inset-e-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-xl text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </label>
      </form>

      {!q && (
        <div className="mt-5 grid gap-5">
          {recent.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-sm font-black">
                  <Clock className="size-4" aria-hidden />
                  {t("search.recent")}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setRecent([]);
                    try {
                      window.localStorage.removeItem(RECENT_KEY);
                    } catch {
                      /* ignore */
                    }
                  }}
                  className="text-xs font-bold text-muted-foreground underline-offset-4 hover:underline"
                >
                  {t("search.clear")}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => submit(item)}
                    className="min-h-9 rounded-full border bg-surface px-3 text-xs font-bold hover:bg-muted"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-3xl border bg-card p-5">
            <h2 className="text-sm font-black">{t("search.suggestions")}</h2>
            <div className="mt-3 grid gap-2">
              {suggestions.products.length === 0 && suggestions.categories.length === 0 && (
                <p className="text-sm text-muted-foreground">{t("search.hint")}</p>
              )}
              {suggestions.categories.map((category) => {
                const Icon = categoryIcon(category.slug);
                return (
                  <button
                    key={category.slug}
                    type="button"
                    onClick={() => void navigate({ to: "/shop", search: { cat: category.slug } })}
                    className="flex min-h-11 items-center gap-3 rounded-xl border bg-surface px-3 text-start text-sm font-bold hover:bg-muted"
                  >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    {category.name.ar}
                    <span className="ms-auto text-[10px] font-bold text-muted-foreground">
                      {t("search.categories")}
                    </span>
                  </button>
                );
              })}
              {suggestions.products.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => submit(product.name.ar)}
                  className="flex min-h-11 items-center gap-3 rounded-xl border bg-surface px-3 text-start text-sm font-bold hover:bg-muted"
                >
                  <Search className="size-4 shrink-0" aria-hidden />
                  <span className="line-clamp-1">{product.name.ar}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {q && (
        <section className="mt-5">
          <h1 className="text-xl font-black">
            {t("shop.resultsFor")} «{q}»
          </h1>
          <p className="text-sm text-muted-foreground">
            {results.length} {t("common.results")}
          </p>

          <div className="mt-4">
            {loading ? (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-72 rounded-3xl" />
                ))}
              </div>
            ) : results.length === 0 ? (
              <EmptyState
                title={`${t("search.noResultsTitle")} «${q}»`}
                body={t("search.noResultsBody")}
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <a
                      href={waLink(`${t("search.noResultsTitle")} «${q}»`)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-success px-4 text-sm font-bold text-on-success"
                    >
                      <MessageCircle className="size-4" aria-hidden />
                      {t("search.askWhatsapp")}
                    </a>
                    <Link
                      to="/shop"
                      className="inline-flex min-h-11 items-center rounded-2xl border bg-surface px-4 text-sm font-bold"
                    >
                      {t("store.shopAll")}
                    </Link>
                  </div>
                }
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {results.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
