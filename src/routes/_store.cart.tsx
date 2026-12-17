import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, X } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { mediaUrl } from "@/lib/api";
import { cartLineKey } from "@/contexts/model";
import { cn } from "@/lib/utils";
import { EmptyState, QtyStepper } from "@/components/kit";
import { ProductArt } from "@/components/store/ProductArt";
import { CouponBox } from "@/components/store/CouponBox";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_store/cart")({
  head: () => ({ meta: [{ title: "سلة الطلبات | متجر فكرة" }] }),
  component: CartPage,
});

function CartPage() {
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const blocked = app.cartHasSoldOut || !app.canOrder;

  if (app.cartDetails.length === 0) {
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
    <div className="mx-auto max-w-6xl px-4 pt-5 pb-4 sm:pt-6">
      <div className="flex items-center gap-2.5">
        <h1 className="text-2xl font-black tracking-tight md:text-3xl">{t("cart.title")}</h1>
        <span className="ltr-iso grid min-w-7 place-items-center rounded-full bg-surface-muted px-2 py-0.5 text-xs font-black text-muted-foreground">
          {app.cartCount}
        </span>
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* items */}
        <section aria-label={t("cart.title")} className="rounded-3xl border bg-card p-4 sm:p-7">
          <ul className="divide-y">
            {app.cartDetails.map(({ product, color, colorId, qty, lineUsd }) => (
              <li
                key={cartLineKey({ productId: product.id, colorId })}
                className="flex items-start gap-3 py-4 first:pt-0 last:pb-0 sm:gap-4 sm:py-5"
              >
                <Link
                  to="/product/$"
                  params={{ _splat: product.slug }}
                  className="size-22 shrink-0 overflow-hidden rounded-2xl sm:size-28"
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
                    className="line-clamp-2 text-sm font-extrabold leading-snug hover:underline sm:text-base"
                  >
                    {product.name.ar}
                  </Link>
                  {color && (
                    <span className="flex w-fit items-center gap-1.5 text-xs text-muted-foreground">
                      <span
                        aria-hidden
                        className="size-3.5 overflow-hidden rounded-full border"
                        style={color.image ? undefined : { background: color.hex }}
                      >
                        {color.image ? (
                          <img
                            src={mediaUrl(color.image)}
                            alt=""
                            className="size-full object-cover"
                          />
                        ) : !color.hex ? (
                          <span className="grid size-full place-items-center bg-secondary text-[8px] text-foreground">
                            {color.name.slice(0, 1)}
                          </span>
                        ) : null}
                      </span>
                      {t("product.color")}: {color.name}
                    </span>
                  )}
                  {product.availability === "soldout" && (
                    <p className="text-xs font-bold text-danger">{t("cart.soldOutLine")}</p>
                  )}
                  <p className="ltr-iso mt-0.5 text-sm font-extrabold sm:text-base">
                    {app.money(lineUsd)}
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

        {/* summary */}
        <aside className="rounded-3xl border bg-card p-5 sm:p-6 lg:sticky lg:top-24">
          <h2 className="text-lg font-extrabold">{t("cart.summaryTitle")}</h2>

          <div className="mt-3 grid gap-2.5 border-t pt-3">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">{t("cart.subtotal")}</span>
              <span className="ltr-iso font-bold">{app.money(app.cartTotalUsd)}</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">{t("coupon.discountRow")}</span>
              <span
                className={cn(
                  "ltr-iso font-bold",
                  app.coupon && app.couponDiscountUsd > 0 && "text-success",
                )}
              >
                {app.coupon && app.couponDiscountUsd > 0
                  ? `−${app.money(app.couponDiscountUsd)}`
                  : app.money(0)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t pt-2.5">
              <span className="text-sm font-black">{t("common.total")}</span>
              <span className="ltr-iso text-lg font-black">{app.money(app.cartGrandTotalUsd)}</span>
            </div>
          </div>

          <div className="mt-4 grid gap-3">
            <CouponBox />
            {blocked && (
              <p
                role="alert"
                className="rounded-xl bg-danger-soft p-2.5 text-xs font-bold text-danger"
              >
                {app.cartHasSoldOut ? t("checkout.blockedSoldOut") : t("checkout.paused")}
              </p>
            )}
            <Button
              disabled={blocked}
              className="h-12 w-full rounded-2xl text-base font-extrabold"
              onClick={() => void navigate({ to: "/checkout" })}
            >
              {t("cart.checkout")}
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
            </Button>
            <Button
              variant="outline"
              className="h-11 w-full rounded-2xl text-sm font-bold"
              onClick={() => void navigate({ to: "/shop" })}
            >
              {t("cart.continue")}
            </Button>
            <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
              {t("cart.deliveryNote")}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
