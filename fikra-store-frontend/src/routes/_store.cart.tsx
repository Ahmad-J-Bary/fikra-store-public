import { createFileRoute, Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { mediaUrl } from "@/shared/lib/api";
import { cartLineKey } from "@/app/contexts/model";
import { EmptyState, ErrorState, Money, QtyStepper, Skeleton } from "@/shared/kit";
import { ProductArt } from "@/modules/storefront/components/ProductArt";
import { CartOrderPanel } from "@/modules/storefront/components/CartOrderPanel";
import { CurrencySwitch } from "@/modules/storefront/components/chrome/currency-switch";
import { useCheckoutCurrency } from "@/modules/storefront/components/use-checkout-currency";
import { useScrolled } from "@/shared/lib/use-scrolled";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

export const Route = createFileRoute("/_store/cart")({
  head: () => ({ meta: [{ title: "سلة الطلبات | متجر فكرة" }] }),
  component: CartPage,
});

function CartPage() {
  const app = useApp();
  const { t } = app;
  const [holdingOrder, setHoldingOrder] = useState(false);
  const scrolled = useScrolled();
  const { checkoutCurrency, checkoutRate, setCheckoutCurrency } = useCheckoutCurrency();

  if (!app.hydrated || !app.catalogReady) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <Skeleton className="h-8 w-40" />
        <div className="mt-4 grid gap-3">
          <Skeleton className="h-24 rounded-3xl" />
          <Skeleton className="h-40 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (app.cartDetails.length === 0 && !holdingOrder) {
    // Lines are saved, but the products did not load yet or the API is down.
    if (app.cart.length > 0) {
      return (
        <div className="mx-auto max-w-2xl px-4 pt-8">
          <ErrorState onRetry={() => void app.reloadCatalog().catch(() => {})} />
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <EmptyState
          title={t("cart.emptyTitle")}
          body={t("cart.emptyBody")}
          action={
            <Button asChild>
              <Link to="/shop">{t("cart.continue")}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-2 pt-2 pb-3 sm:px-2">
      <div
        className={cn(
          "fikra-sticky-filters sticky top-16 z-30 -mx-2 bg-background/95 px-2 pt-1 backdrop-blur-sm md:top-18.5",
          scrolled && "border-b border-border/80 pb-2",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <h1 className="truncate text-2xl font-black tracking-tight md:text-3xl">
              {t("cart.title")}
            </h1>
            <span className="ltr-iso grid min-w-7 shrink-0 place-items-center rounded-full bg-surface-muted px-2 py-0.5 text-xs font-bold text-muted-foreground">
              {app.cartCount}
            </span>
          </div>
          <CurrencySwitch value={checkoutCurrency} onChange={setCheckoutCurrency} />
        </div>
      </div>

      <div className="mt-2 grid items-start gap-2 lg:grid-cols-[minmax(0,1fr)_min(400px,38vw)]">
        <section aria-label={t("cart.title")} className="rounded-2xl border bg-card p-2">
          <ul className="divide-y divide-border">
            {app.cartDetails.map(({ product, color, colorId, qty, lineUsd }) => (
              <li
                key={cartLineKey({ productId: product.id, colorId })}
                className="flex items-start gap-2.5 py-3 first:pt-0 last:pb-0 sm:gap-3 sm:py-3.5"
              >
                <Link
                  to="/product/$"
                  params={{ _splat: product.slug }}
                  className="size-20 shrink-0 overflow-hidden rounded-xl sm:size-24"
                >
                  {color?.image ? (
                    <img
                      src={mediaUrl(color.image)}
                      alt={product.name.ar}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  ) : (
                    <ProductArt
                      product={product}
                      className="size-full rounded-none"
                      iconClass="size-7"
                    />
                  )}
                </Link>

                <div className="grid min-w-0 flex-1 gap-1">
                  <Link
                    to="/product/$"
                    params={{ _splat: product.slug }}
                    className="line-clamp-2 text-sm font-semibold leading-snug hover:underline"
                  >
                    {product.name.ar}
                  </Link>
                  {color && (
                    <span className="flex w-fit items-center gap-1.5 text-xs text-muted-foreground">
                      <span
                        aria-hidden
                        className="size-3.5 shrink-0 overflow-hidden rounded-full border"
                        style={color.hex ? { background: color.hex } : undefined}
                      >
                        {!color.hex && (
                          <span className="grid size-full place-items-center bg-secondary text-[8px] text-foreground">
                            {color.name.slice(0, 1)}
                          </span>
                        )}
                      </span>
                      {t("product.color")}: {color.name}
                    </span>
                  )}
                  {product.availability === "soldout" && (
                    <p className="text-xs font-bold text-danger">{t("cart.soldOutLine")}</p>
                  )}
                  <p className="mt-0.5 text-sm font-semibold tabular-nums">
                    <Money usd={lineUsd} currency={checkoutCurrency} rate={checkoutRate} />
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const removed = { productId: product.id, colorId, qty };
                      app.removeLine(product.id, colorId);
                      toast.success(t("cart.removed"), {
                        description: product.name.ar,
                        action: {
                          label: t("common.undo"),
                          onClick: () =>
                            app.addToCart(removed.productId, removed.qty, removed.colorId),
                        },
                      });
                    }}
                    aria-label={`${t("common.remove")} ${product.name.ar}`}
                    className="grid size-7 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                  <QtyStepper
                    compact
                    value={qty}
                    onChange={(next) => app.setQty(product.id, next, colorId)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <CartOrderPanel onPlacingChange={setHoldingOrder} />
      </div>
    </div>
  );
}
