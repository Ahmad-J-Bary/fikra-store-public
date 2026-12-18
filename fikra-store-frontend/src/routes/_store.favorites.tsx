import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, User } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";
import { EmptyState } from "@/shared/kit";
import { ProductCard } from "@/modules/storefront/components/ProductCard";

export const Route = createFileRoute("/_store/favorites")({
  head: () => ({ meta: [{ title: "المفضلة | متجر فكرة" }] }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const app = useApp();
  const { t } = app;
  const favorites = app.products.filter(
    (product) => app.favorites.includes(product.id) && product.status === "active",
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pt-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight md:text-3xl">{t("fav.title")}</h1>
          <p className="max-w-xl text-sm text-muted-foreground">{t("fav.body")}</p>
        </div>
        {app.role !== "customer" && (
          <Link
            to="/account"
            search={{ tab: "profile" }}
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl border bg-surface px-4 text-xs font-bold hover:bg-muted"
          >
            <User className="size-4" aria-hidden />
            {t("store.account")}
          </Link>
        )}
      </div>

      <div className="mt-5">
        {favorites.length === 0 ? (
          <EmptyState
            icon={<Heart className="size-6" />}
            title={t("fav.emptyTitle")}
            body={t("fav.emptyBody")}
            action={
              <Link
                to="/shop"
                className="min-h-11 rounded-2xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
              >
                {t("fav.browse")}
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {favorites.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
