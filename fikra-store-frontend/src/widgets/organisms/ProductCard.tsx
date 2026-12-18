import { Link } from "@tanstack/react-router";
import { Heart, Plus } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { discountPct, type Product } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { AvailabilityBadge, PriceBlock } from "@/shared/kit";
import { ProductArt } from "@/modules/storefront/components/ProductArt";

export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const app = useApp();
  const { t } = app;
  const fav = app.favorites.includes(product.id);
  const soldOut = product.availability === "soldout";
  const disabled = soldOut || !app.canOrder;
  const pct = discountPct(product);

  return (
    <article
      className={cn(
        "reveal group relative flex flex-col overflow-hidden rounded-3xl border bg-card shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift motion-reduce:transform-none",
        className,
      )}
    >
      <div className="relative">
        <Link
          to="/product/$"
          params={{ _splat: product.slug }}
          className="block"
          aria-label={product.name.ar}
        >
          <ProductArt
            product={product}
            className="transition duration-500 group-hover:scale-[1.03] motion-reduce:transform-none"
          />
        </Link>
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            {pct > 0 && (
              <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-black text-primary-foreground">
                <span className="ltr-iso">-{pct}%</span>
              </span>
            )}
            {product.isNew && (
              <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-black text-accent-foreground">
                {t("product.newTag")}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => app.toggleFavorite(product.id)}
            aria-pressed={fav}
            aria-label={fav ? t("product.favorited") : t("product.favorite")}
            className="pointer-events-auto grid size-10 place-items-center rounded-full border border-border/60 bg-card/90 backdrop-blur-sm transition hover:bg-card"
          >
            <Heart className={cn("size-4.5", fav && "fill-danger text-danger")} aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <AvailabilityBadge value={product.availability} />
        <Link
          to="/product/$"
          params={{ _splat: product.slug }}
          className="line-clamp-2 text-sm font-bold leading-snug hover:underline sm:text-[15px]"
        >
          {product.name.ar}
        </Link>
        <div className="mt-auto grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 pt-1">
          <PriceBlock product={product} />
          <button
            type="button"
            disabled={disabled}
            title={
              soldOut
                ? t("status.soldout")
                : !app.canOrder
                  ? t("store.pausedBody")
                  : t("product.addToCart")
            }
            onClick={() => {
              app.addToCart(product.id);
              toast.success(t("product.added"), { description: product.name.ar });
            }}
            aria-label={`${t("product.addToCart")} — ${product.name.ar}`}
            className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
          >
            <Plus className="size-5" aria-hidden />
          </button>
        </div>
      </div>
    </article>
  );
}
