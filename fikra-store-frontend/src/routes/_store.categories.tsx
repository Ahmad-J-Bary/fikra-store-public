import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { useApp } from "@/shared/lib/app-state";
import { tierVisible } from "@/shared/lib/mock";
import { mediaUrl } from "@/shared/lib/api";
import { categoryIcon } from "@/modules/storefront/components/categories";
import { EmptyState, Skeleton } from "@/shared/kit";
import { useSimulatedLoad } from "@/shared/lib/use-simulated-load";
import { useScrolled } from "@/shared/lib/use-scrolled";
import { cn } from "@/shared/lib/utils";

export const Route = createFileRoute("/_store/categories")({
  head: () => ({
    meta: [
      { title: "كل الأقسام | متجر فكرة" },
      { name: "description", content: "تصفّح كل أقسام متجر فكرة واختر القسم الذي تريده." },
    ],
  }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const app = useApp();
  const { t } = app;
  const loading = useSimulatedLoad(380);
  const scrolled = useScrolled();

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of app.activeProducts) {
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
    }
    return app.categories
      .filter((category) => category.active !== false && tierVisible(category, app.customerTier))
      .sort((a, b) => a.order - b.order || a.name.ar.localeCompare(b.name.ar, "ar"))
      .map((category) => ({ ...category, count: counts.get(category.slug) ?? 0 }));
  }, [app.activeProducts, app.categories, app.customerTier]);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-4">
      {/* Pins under the storefront header while scrolling. */}
      <div
        className={cn(
          "fikra-sticky-filters sticky top-16 z-30 -mx-4 bg-background/95 px-4 pt-1 backdrop-blur-sm md:top-18.5",
          scrolled && "border-b border-border/80 pb-2.5",
        )}
      >
        <h1 className="truncate text-2xl font-black tracking-tight md:text-3xl">
          {t("categoriesPage.title")}
        </h1>
      </div>
      <div className="mt-4">
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-3xl" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            title={t("categoriesPage.emptyTitle")}
            body={t("categoriesPage.emptyBody")}
            action={
              <Link
                to="/shop"
                className="inline-flex min-h-11 items-center rounded-2xl bg-primary px-4 text-sm font-bold text-primary-foreground"
              >
                {t("store.shopAll")}
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {categories.map((category) => {
              const Icon = categoryIcon(category.slug);
              return (
                <Link
                  key={category.slug}
                  to="/shop"
                  search={{ cat: category.slug }}
                  className="group flex flex-col gap-3 rounded-3xl border bg-card p-3 transition hover:-translate-y-0.5 hover:shadow-card sm:p-4"
                >
                  {category.image ? (
                    <img
                      src={mediaUrl(category.image)}
                      alt={category.name.ar}
                      loading="lazy"
                      className="aspect-4/3 w-full rounded-2xl object-cover"
                    />
                  ) : (
                    <span className="grid aspect-4/3 w-full place-items-center rounded-2xl bg-secondary transition group-hover:bg-accent">
                      <Icon className="size-10" strokeWidth={1.5} aria-hidden />
                    </span>
                  )}
                  <span className="text-sm font-extrabold sm:text-base">{category.name.ar}</span>
                  <span className="text-xs text-muted-foreground">
                    {t("categoriesPage.productsCount", { count: category.count })}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
