import type { ReactNode } from "react";
import { cn } from "@fikra/utils";

/** Amount first in Arabic reading order, then the currency mark: `1200.00 ل.س`. */
export function MoneyText({
  amount,
  symbol,
  className,
}: {
  amount: string;
  symbol: string;
  className?: string;
}) {
  return (
    <span dir="rtl" className={cn("inline-flex items-baseline gap-1", className)}>
      <span className="ltr-iso">{amount}</span>
      <span>{symbol}</span>
    </span>
  );
}

export function PriceBlock({
  price,
  compareAt,
  compareAtClassName,
  badge,
  badgeClassName,
  large,
  stacked,
}: {
  price: ReactNode;
  compareAt?: ReactNode;
  compareAtClassName?: string;
  badge?: ReactNode;
  badgeClassName?: string;
  large?: boolean;
  stacked?: boolean;
}) {
  return (
    <div className={cn("grid justify-items-start gap-0.5", stacked && "gap-1")}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("font-black tracking-tight", large ? "text-3xl" : "text-base")}>
          {price}
        </span>
        {badge ? (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] font-extrabold",
              badgeClassName ?? "bg-accent text-accent-foreground",
            )}
          >
            {badge}
          </span>
        ) : null}
      </div>
      {compareAt ? (
        <span
          className={cn(
            "text-muted-foreground line-through decoration-current [&_*]:line-through",
            compareAtClassName,
          )}
        >
          {compareAt}
        </span>
      ) : null}
    </div>
  );
}

export function WholesalePrices({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: ReactNode }[];
}) {
  if (rows.length === 0) return null;
  return (
    <dl className="grid gap-1.5 rounded-2xl border bg-surface-muted p-3 text-sm">
      <p className="text-xs font-bold text-muted-foreground">{title}</p>
      {rows.map((row) => (
        <div key={row.label} className="flex items-center justify-between gap-3">
          <dt>{row.label}</dt>
          <dd className="font-bold">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DiscountPreview({
  originalLabel,
  finalLabel,
  savedLabel,
  original,
  final,
  saved,
}: {
  originalLabel: string;
  finalLabel: string;
  savedLabel: string;
  original: ReactNode;
  final: ReactNode;
  saved: ReactNode;
}) {
  return (
    <dl className="grid gap-2 rounded-2xl border bg-surface-muted p-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <dt className="text-muted-foreground">{originalLabel}</dt>
        <dd className="line-through">{original}</dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-muted-foreground">{finalLabel}</dt>
        <dd className="font-extrabold text-primary">{final}</dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-muted-foreground">{savedLabel}</dt>
        <dd className="ltr-iso font-extrabold">{saved}</dd>
      </div>
    </dl>
  );
}
