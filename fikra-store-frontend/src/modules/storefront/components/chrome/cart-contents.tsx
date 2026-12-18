import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Heart,
  Menu,
  MessageCircle,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  Store,
  User,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { SocialGlyph } from "../SocialIcons";
import { SocialLinks } from "../SocialBar";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { STORE } from "@/shared/lib/store-config";
import { waLink } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { mediaUrl } from "@/shared/lib/api";
import { cartLineKey } from "@/app/contexts/model";
import { QtyStepper } from "@/shared/kit";
import { ProductArt } from "../ProductArt";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/shared/ui/sheet";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { CouponBox } from "../CouponBox";

export function CartContents({
  onNavigate,
  inDrawer,
}: {
  onNavigate?: () => void;
  inDrawer?: boolean;
}) {
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const blocked = app.cartHasSoldOut || !app.canOrder;

  if (app.cartDetails.length === 0) {
    return (
      <div className="grid gap-4 py-10 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-surface-muted">
          <ShoppingBag className="size-6 text-muted-foreground" aria-hidden />
        </span>
        <p className="font-extrabold">{t("cart.emptyTitle")}</p>
        <p className="mx-auto max-w-xs text-sm text-muted-foreground">{t("cart.emptyBody")}</p>
        <Button
          onClick={() => {
            onNavigate?.();
            void navigate({ to: "/shop" });
          }}
        >
          {t("cart.continue")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ul className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto pe-1">
        {app.cartDetails.map(({ product, color, colorId, qty, lineUsd }) => (
          <li
            key={cartLineKey({ productId: product.id, colorId })}
            className="flex gap-3 rounded-2xl border bg-surface p-2.5"
          >
            <Link
              to="/product/$"
              params={{ _splat: product.slug }}
              onClick={onNavigate}
              className="size-20 shrink-0 overflow-hidden rounded-xl"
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
              <div className="flex items-start justify-between gap-2">
                <Link
                  to="/product/$"
                  params={{ _splat: product.slug }}
                  onClick={onNavigate}
                  className="line-clamp-2 text-sm font-bold leading-snug hover:underline"
                >
                  {product.name.ar}
                </Link>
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
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
              {color && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-bold">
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
                  {color.name}
                </span>
              )}
              <p className="ltr-iso text-xs text-muted-foreground">{app.money(lineUsd / qty)}</p>
              {product.availability === "soldout" && (
                <p className="text-xs font-bold text-danger">{t("cart.soldOutLine")}</p>
              )}
              <div className="mt-1 flex items-center justify-between gap-2">
                <QtyStepper
                  compact
                  value={qty}
                  onChange={(next) => app.setQty(product.id, next, colorId)}
                />
                <span className="ltr-iso text-sm font-extrabold">{app.money(lineUsd)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-3 grid gap-3 border-t pt-3">
        {inDrawer && (
          <label className="grid gap-1 text-xs font-bold">
            {t("cart.orderNote")}
            <Textarea
              value={app.cartNote}
              onChange={(event) => app.setCartNote(event.target.value)}
              placeholder={t("cart.notePlaceholder")}
              rows={2}
              className="text-sm"
            />
          </label>
        )}
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between text-sm font-bold">
            <span>{t("cart.subtotal")}</span>
            <span className="ltr-iso">{app.money(app.cartTotalUsd)}</span>
          </div>
          <div className="flex items-center justify-between text-sm font-bold">
            <span>{t("coupon.discountRow")}</span>
            <span
              className={cn("ltr-iso", app.coupon && app.couponDiscountUsd > 0 && "text-success")}
            >
              {app.coupon && app.couponDiscountUsd > 0
                ? `−${app.money(app.couponDiscountUsd)}`
                : app.money(0)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t pt-1.5 text-sm font-black">
            <span>{t("common.total")}</span>
            <span className="ltr-iso text-lg font-black">{app.money(app.cartGrandTotalUsd)}</span>
          </div>
        </div>
        <CouponBox />
        <p className="rounded-xl bg-surface-muted p-2.5 text-xs text-muted-foreground">
          {t("cart.deliveryNote")}
        </p>
        {blocked && (
          <p role="alert" className="rounded-xl bg-danger-soft p-2.5 text-xs font-bold text-danger">
            {app.cartHasSoldOut ? t("checkout.blockedSoldOut") : t("checkout.paused")}
          </p>
        )}
        <Button
          disabled={blocked}
          className="h-12 w-full rounded-2xl text-base font-extrabold"
          onClick={() => {
            onNavigate?.();
            void navigate({ to: "/checkout" });
          }}
        >
          {t("cart.checkout")}
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
        </Button>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            void navigate({ to: "/cart" });
          }}
          className="min-h-9 text-xs font-bold text-muted-foreground underline-offset-4 hover:underline"
        >
          {t("cart.view")}
        </button>
      </div>
    </div>
  );
}
