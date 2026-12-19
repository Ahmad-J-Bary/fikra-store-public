import type { ReactNode } from "react";
import { cn } from "@fikra/utils";

export function PriceBlock({
  price,
  compareAt,
  compareAtClassName,
  badge,
  badgeClassName,
  large,
  stacked,
}: {
  price: string;
  compareAt?: string;
  compareAtClassName?: string;
  badge?: ReactNode;
  badgeClassName?: string;
  large?: boolean;
  stacked?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-baseline gap-x-2 gap-y-1",
        stacked && "flex-col items-start",
      )}
    >
      <span className={cn("ltr-iso font-black tracking-tight", large ? "text-3xl" : "text-base")}>
        {price}
      </span>
      {compareAt ? (
        <span className={cn("ltr-iso text-muted-foreground line-through", compareAtClassName)}>
          {compareAt}
        </span>
      ) : null}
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
  );
}

export function WholesalePrices({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: string }[];
}) {
  if (rows.length === 0) return null;
  return (
    <dl className="grid gap-1.5 rounded-2xl border bg-surface-muted p-3 text-sm">
      <p className="text-xs font-bold text-muted-foreground">{title}</p>
      {rows.map((row) => (
        <div key={row.label} className="flex items-center justify-between gap-3">
          <dt>{row.label}</dt>
          <dd className="ltr-iso font-bold">{row.value}</dd>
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
  original: string;
  final: string;
  saved: string;
}) {
  return (
    <dl className="grid gap-2 rounded-2xl border bg-surface-muted p-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <dt className="text-muted-foreground">{originalLabel}</dt>
        <dd className="ltr-iso line-through">{original}</dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-muted-foreground">{finalLabel}</dt>
        <dd className="ltr-iso font-extrabold text-primary">{final}</dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-muted-foreground">{savedLabel}</dt>
        <dd className="ltr-iso font-extrabold">{saved}</dd>
      </div>
    </dl>
  );
}
