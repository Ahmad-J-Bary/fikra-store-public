import { AppLink } from "@/shared/navigation";
import { toast } from "sonner";
import { ProductCard as ProductCardView } from "@fikra/ui";
import { useApp } from "@/shared/lib/app-state";
import { customerDiscountPct, type Product } from "@/shared/lib/mock";
import { AvailabilityBadge, PriceBlock } from "@/shared/kit";
import { ProductArt } from "@/modules/storefront/components/ProductArt";

export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const app = useApp();
  const { t } = app;
  const fav = app.favorites.includes(product.id);
  const soldOut = product.availability === "soldout";
  const disabled = soldOut || !app.canOrder;
  const pct = customerDiscountPct(product, app.customerTier);

  return (
    <ProductCardView
      {...(className ? { className } : {})}
      media={
        <AppLink href={`/product/${product.slug}`} className="block" aria-label={product.name.ar}>
          <ProductArt
            product={product}
            className="aspect-[4/3] transition duration-500 group-hover:scale-[1.04] motion-reduce:transform-none"
          />
        </AppLink>
      }
      {...(pct > 0 ? { discountLabel: `-${pct}%` } : {})}
      {...(product.isNew ? { newLabel: t("product.newTag") } : {})}
      favorite={fav}
      favoriteLabel={fav ? t("product.favorited") : t("product.favorite")}
      onToggleFavorite={() => app.toggleFavorite(product.id)}
      availability={
        <AvailabilityBadge
          value={product.availability}
          className="gap-1 px-2 py-0.5 text-[10px] shadow-sm ring-1 ring-current/10 backdrop-blur-sm"
        />
      }
      title={
        <AppLink
          href={`/product/${product.slug}`}
          className="line-clamp-2 text-[13px] font-bold leading-[1.45] transition-colors hover:text-[color:var(--primary-text)] sm:text-sm"
        >
          {product.name.ar}
        </AppLink>
      }
      price={<PriceBlock product={product} hideDiscountBadge />}
      addDisabled={disabled}
      addTitle={
        soldOut
          ? t("status.soldout")
          : !app.canOrder
            ? t("store.pausedBody")
            : t("product.addToCart")
      }
      addLabel={`${t("product.addToCart")} — ${product.name.ar}`}
      onAdd={() => {
        app.addToCart(product.id);
        toast.success(t("product.added"), { description: product.name.ar });
      }}
    />
  );
}
