import { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, Check, Copy, Minus, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useApp } from "@/lib/app-state";
import type {
  Availability,
  Discount,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
} from "@/lib/mock";
import { finalUsd, discountPct, tierUnitUsd } from "@/lib/mock";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/* ---------------- price ---------------- */
export function PriceBlock({
  product,
  large,
  stacked,
  qty = 1,
}: {
  product: Product;
  large?: boolean;
  stacked?: boolean;
  qty?: number;
}) {
  const { money, t, customerTier } = useApp();
  const pct = discountPct(product);
  const tierPrice = tierUnitUsd(product, customerTier, qty);
  const wholesale =
    customerTier !== "retail" &&
    product.wholesalePrice != null &&
    qty >= (product.wholesaleMinQty ?? 10);

  if (tierPrice != null) {
    return (
      <div
        className={cn(
          "flex flex-wrap items-baseline gap-x-2 gap-y-1",
          stacked && "flex-col items-start",
        )}
      >
        <span className={cn("ltr-iso font-black tracking-tight", large ? "text-3xl" : "text-base")}>
          {money(tierPrice)}
        </span>
        <span className="ltr-iso text-xs text-muted-foreground line-through">
          {money(finalUsd(product))}
        </span>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-extrabold text-secondary-foreground">
          {t(wholesale ? "price.wholesale" : "price.halfWholesale")}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-baseline gap-x-2 gap-y-1",
        stacked && "flex-col items-start",
      )}
    >
      <span className={cn("ltr-iso font-black tracking-tight", large ? "text-3xl" : "text-base")}>
        {money(finalUsd(product))}
      </span>
      {product.discount && (
        <>
          <span className="ltr-iso text-sm text-muted-foreground line-through">
            {money(product.priceUsd)}
          </span>
          <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-extrabold text-accent-foreground">
            <span className="ltr-iso">{pct}%</span> {t("status.discountPct")}
          </span>
        </>
      )}
    </div>
  );
}

/** Shows the half-wholesale and wholesale prices for approved customers. */
export function WholesalePrices({ product }: { product: Product }) {
  const { money, t, customerTier } = useApp();
  const half = product.halfWholesalePrice;
  const whole = product.wholesalePrice;
  if (customerTier === "retail" || (half == null && whole == null)) return null;
  const halfFrom = product.halfWholesaleMinQty ?? 1;
  const wholesaleFrom = product.wholesaleMinQty ?? 10;
  return (
    <dl className="grid gap-1.5 rounded-2xl border bg-surface-muted p-3 text-sm">
      <p className="text-xs font-bold text-muted-foreground">{t("price.wholesaleTitle")}</p>
      {half != null && (
        <div className="flex items-center justify-between gap-3">
          <dt>
            {t("price.halfWholesale")}
            {(halfFrom > 1 || wholesaleFrom > 1) && (
              <span className="ms-1 text-xs text-muted-foreground">
                ({t("price.fromQty")} {halfFrom}
                {wholesaleFrom - 1 >= halfFrom ? ` ${t("price.toQty")} ${wholesaleFrom - 1}` : ""})
              </span>
            )}
          </dt>
          <dd className="ltr-iso font-bold">{money(half)}</dd>
        </div>
      )}
      {whole != null && (
        <div className="flex items-center justify-between gap-3">
          <dt>
            {t("price.wholesale")}
            <span className="ms-1 text-xs text-muted-foreground">
              ({t("price.fromQty")} {wholesaleFrom})
            </span>
          </dt>
          <dd className="ltr-iso font-bold">{money(whole)}</dd>
        </div>
      )}
    </dl>
  );
}

export function DiscountPreview({
  priceUsd,
  discount,
}: {
  priceUsd: number;
  discount: Discount | null;
}) {
  const { money, t } = useApp();
  const fake = { priceUsd, discount } as Product;
  const final = finalUsd(fake);
  const saved = priceUsd > 0 ? Math.round((1 - final / priceUsd) * 100) : 0;
  return (
    <dl className="grid gap-2 rounded-2xl border bg-surface-muted p-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <dt className="text-muted-foreground">{t("editor.resultOriginal")}</dt>
        <dd className="ltr-iso line-through">{money(priceUsd)}</dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-muted-foreground">{t("editor.resultFinal")}</dt>
        <dd className="ltr-iso font-extrabold text-primary">{money(final)}</dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-muted-foreground">{t("editor.resultSaved")}</dt>
        <dd className="ltr-iso font-extrabold">{saved}%</dd>
      </div>
    </dl>
  );
}

