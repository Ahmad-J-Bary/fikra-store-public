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

/* ---------------- loading helper ---------------- */
export function useSimulatedLoad(ms = 550) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const id = window.setTimeout(() => setLoading(false), ms);
    return () => window.clearTimeout(id);
  }, [ms]);
  return loading;
}

/* ---------------- badges ---------------- */
const orderTone: Record<OrderStatus, string> = {
  new: "bg-info-soft text-info",
  confirmed: "bg-accent text-accent-foreground",
  preparing: "bg-warning-soft text-warning",
  ready: "bg-success-soft text-success",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-danger-soft text-danger",
};

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const { t } = useApp();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
        orderTone[status],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {t(`status.${status}`)}
    </span>
  );
}

const availTone: Record<Availability, string> = {
  available: "bg-success-soft text-success",
  limited: "bg-warning-soft text-warning",
  soldout: "bg-muted text-muted-foreground",
};

export function AvailabilityBadge({ value }: { value: Availability }) {
  const { t } = useApp();
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
        availTone[value],
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {t(`status.${value}`)}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const { t } = useApp();
  const tone =
    status === "paid"
      ? "bg-success-soft text-success"
      : status === "refundedOutside"
        ? "bg-warning-soft text-warning"
        : "bg-danger-soft text-danger";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
        tone,
      )}
    >
      {t(`status.${status}`)}
    </span>
  );
}

export function InvoiceBadge({ order }: { order: Order }) {
  const { t } = useApp();
  return order.invoice ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">
      {t("status.invoiceIssued")}
      <span className="ltr-iso opacity-70">{order.invoice.no}</span>
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">
      {t("status.invoiceNotIssued")}
    </span>
  );
}

export function ProductStatusBadge({ status }: { status: Product["status"] }) {
  const { t } = useApp();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold",
        status === "active" ? "bg-success-soft text-success" : "bg-muted text-muted-foreground",
      )}
    >
      {t(`status.${status}`)}
    </span>
  );
}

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
      <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-1", stacked && "flex-col items-start")}>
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

/* ---------------- states ---------------- */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed bg-surface-muted/40 px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-surface text-muted-foreground shadow-card">
        {icon ?? <AlertTriangle className="size-6" />}
      </span>
      <p className="text-base font-extrabold">{title}</p>
      {body && <p className="max-w-sm text-sm text-muted-foreground">{body}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const { t } = useApp();
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-danger/30 bg-danger-soft/50 px-6 py-12 text-center"
    >
      <AlertTriangle className="size-7 text-danger" />
      <p className="font-extrabold text-danger">{t("common.error")}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{t("common.errorBody")}</p>
      <Button variant="outline" onClick={onRetry ?? (() => window.location.reload())}>
        <RotateCcw className="size-4" />
        {t("common.retry")}
      </Button>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-xl", className)} />;
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-3xl border bg-surface p-0">
          <Skeleton className="aspect-square w-full rounded-none" />
          <div className="grid gap-2 p-4">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function RowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="grid gap-2">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full rounded-2xl" />
      ))}
    </div>
  );
}

/* ---------------- layout bits ---------------- */
export function PageHeader({
  title,
  description,
  action,
  breadcrumb,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  breadcrumb?: ReactNode;
}) {
  return (
    <header className="grid gap-2">
      {breadcrumb}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-2xl font-black tracking-tight md:text-3xl">{title}</h1>
          {description && <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
    </header>
  );
}

export function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor} className="text-sm font-bold">
        {label}
        {required && <span className="text-danger"> *</span>}
      </Label>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-bold text-danger">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border bg-surface px-3 py-1 text-xs font-bold text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function CopyChip({ value, label }: { value: string; label?: string }) {
  const { t } = useApp();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(t("common.copied"));
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error(t("common.error"));
    }
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border bg-surface px-3 text-sm font-bold transition hover:bg-muted"
      aria-label={`${label ?? t("common.copy")}: ${value}`}
    >
      <span className="ltr-iso">{value}</span>
      {copied ? (
        <Check className="size-4 text-success" />
      ) : (
        <Copy className="size-4 text-muted-foreground" />
      )}
    </button>
  );
}

export function QtyStepper({
  value,
  onChange,
  max = 20,
  compact,
}: {
  value: number;
  onChange: (next: number) => void;
  max?: number;
  compact?: boolean;
}) {
  const dec = () => onChange(Math.max(1, value - 1));
  const inc = () => onChange(Math.min(max, value + 1));
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border bg-surface p-1">
      <button
        type="button"
        onClick={dec}
        disabled={value <= 1}
        aria-label="-"
        className={cn(
          "grid place-items-center rounded-lg transition hover:bg-muted disabled:opacity-40",
          compact ? "size-8" : "size-9",
        )}
      >
        <Minus className="size-4" />
      </button>
      <output className="ltr-iso min-w-8 text-center text-sm font-extrabold">{value}</output>
      <button
        type="button"
        onClick={inc}
        disabled={value >= max}
        aria-label="+"
        className={cn(
          "grid place-items-center rounded-lg transition hover:bg-muted disabled:opacity-40",
          compact ? "size-8" : "size-9",
        )}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}

/* ---------------- confirm ---------------- */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel,
  onConfirm,
  destructive,
  requireText,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  destructive?: boolean;
  requireText?: string;
}) {
  const { t } = useApp();
  const [typed, setTyped] = useState("");
  useEffect(() => {
    if (!open) setTyped("");
  }, [open]);
  const blocked = Boolean(requireText) && typed.trim() !== requireText;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{body}</DialogDescription>
        </DialogHeader>
        {requireText && (
          <Field label={`${t("common.confirm")}: ${requireText}`}>
            <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus />
          </Field>
        )}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={blocked}
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- contrast ---------------- */
function luminance(hex: string): number {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const channels = [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** Returns a readable foreground for the given background (AA for normal text). */
export function readableOn(bg: string): string {
  return contrastRatio(bg, "#ffffff") >= contrastRatio(bg, "#111814") ? "#ffffff" : "#111814";
}
