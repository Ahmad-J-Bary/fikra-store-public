import type { ReactNode } from "react";
import {
  AdminSheet as AdminSheetView,
  Chip,
  ConfirmDialog as ConfirmDialogView,
  CopyChip as CopyChipView,
  DiscountPreview as DiscountPreviewView,
  EmptyState,
  ErrorState as ErrorStateView,
  Field,
  PageHeader,
  PanelSection,
  MoneyText,
  PriceBlock as PriceBlockView,
  ProductGridSkeleton,
  PulseSkeleton,
  QtyStepper,
  RowsSkeleton,
  SwitchRow,
  ToneBadge,
  WholesalePrices as WholesalePricesView,
} from "@fikra/ui";
import { useApp } from "@/shared/lib/app-state";
import { convert, currencySymbol, formatAmount, type Currency } from "@/shared/lib/format";
import { USD_TO_SYP } from "@/shared/lib/store-config";
import { cn } from "@/shared/lib/utils";
import {
  discountPct,
  finalUsd,
  hasDiscount,
  tierUnitUsd,
  type Availability,
  type Discount,
  type Order,
  type OrderStatus,
  type PaymentStatus,
  type Product,
} from "@/shared/lib/mock";

const orderTone: Record<OrderStatus, string> = {
  new: "bg-info-soft text-info",
  confirmed: "bg-accent text-accent-foreground",
  completed: "bg-success-soft text-success",
  cancelled: "bg-danger-soft text-danger",
};

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const { t } = useApp();
  return (
    <ToneBadge dot className={`${orderTone[status]} ${className ?? ""}`}>
      {t(`status.${status}`)}
    </ToneBadge>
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
    <ToneBadge dot className={`w-fit ${availTone[value]}`}>
      {t(`status.${value}`)}
    </ToneBadge>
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
  return <ToneBadge className={tone}>{t(`status.${status}`)}</ToneBadge>;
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
    <ToneBadge
      className={
        status === "active" ? "bg-success-soft text-success" : "bg-muted text-muted-foreground"
      }
    >
      {t(`status.${status}`)}
    </ToneBadge>
  );
}

export function Money({
  usd,
  className,
  minus,
  currency,
  rate,
}: {
  usd: number;
  className?: string;
  minus?: boolean;
  currency?: Currency;
  rate?: number | undefined;
}) {
  const app = useApp();
  const shown = currency ?? app.currency;
  const fx = shown === "SYP" ? (rate && rate > 0 ? rate : USD_TO_SYP) : 1;
  const price = (
    <MoneyText
      amount={formatAmount(shown === "SYP" ? usd * fx : convert(usd, shown), shown)}
      symbol={currencySymbol(shown)}
    />
  );
  if (!minus) {
    return className ? <span className={className}>{price}</span> : price;
  }
  return <span className={cn("inline-flex items-baseline gap-0.5", className)}>−{price}</span>;
}

export function PriceBlock({
  product,
  large,
  stacked,
  qty = 1,
  currency,
}: {
  product: Product;
  large?: boolean;
  stacked?: boolean;
  qty?: number;
  currency?: Currency;
}) {
  const { t, customerTier } = useApp();
  const pct = discountPct(product);
  const tierPrice = tierUnitUsd(product, customerTier, qty);
  const wholesale =
    customerTier !== "retail" &&
    product.wholesalePrice != null &&
    tierPrice === product.wholesalePrice;

  if (tierPrice != null) {
    return (
      <PriceBlockView
        price={<Money usd={tierPrice} {...(currency ? { currency } : {})} />}
        compareAt={<Money usd={finalUsd(product)} {...(currency ? { currency } : {})} />}
        compareAtClassName="text-xs"
        badge={t(wholesale ? "price.wholesale" : "price.halfWholesale")}
        badgeClassName="bg-secondary text-secondary-foreground"
        {...(large ? { large } : {})}
        {...(stacked ? { stacked } : {})}
      />
    );
  }

  return (
    <PriceBlockView
      price={<Money usd={finalUsd(product)} {...(currency ? { currency } : {})} />}
      {...(hasDiscount(product)
        ? {
            compareAt: <Money usd={product.priceUsd} {...(currency ? { currency } : {})} />,
            compareAtClassName: "text-sm",
            badge: <span className="ltr-iso">{pct}%</span>,
          }
        : {})}
      {...(large ? { large } : {})}
      {...(stacked ? { stacked } : {})}
    />
  );
}

export function WholesalePrices({ product, currency }: { product: Product; currency?: Currency }) {
  const { t, customerTier } = useApp();
  const half = product.halfWholesalePrice;
  const whole = product.wholesalePrice;
  if (customerTier === "retail" || (half == null && whole == null)) return null;
  const rows = [
    ...(half != null
      ? [
          {
            label: t("price.halfWholesale"),
            value: <Money usd={half} {...(currency ? { currency } : {})} />,
          },
        ]
      : []),
    ...(whole != null
      ? [
          {
            label: t("price.wholesale"),
            value: <Money usd={whole} {...(currency ? { currency } : {})} />,
          },
        ]
      : []),
  ];
  return <WholesalePricesView title={t("price.wholesaleTitle")} rows={rows} />;
}

export function DiscountPreview({
  priceUsd,
  discount,
}: {
  priceUsd: number;
  discount: Discount | null;
}) {
  const { t } = useApp();
  const fake = { priceUsd, discount } as Product;
  const final = finalUsd(fake);
  const saved = priceUsd > 0 ? Math.round((1 - final / priceUsd) * 100) : 0;
  return (
    <DiscountPreviewView
      originalLabel={t("editor.resultOriginal")}
      finalLabel={t("editor.resultFinal")}
      savedLabel={t("editor.resultSaved")}
      original={<Money usd={priceUsd} />}
      final={<Money usd={final} />}
      saved={`${saved}%`}
    />
  );
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const { t } = useApp();
  return (
    <ErrorStateView
      title={t("common.error")}
      body={t("common.errorBody")}
      retryLabel={t("common.retry")}
      {...(onRetry ? { onRetry } : {})}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <PulseSkeleton {...(className ? { className } : {})} />;
}

export function CopyChip({ value, label }: { value: string; label?: string }) {
  const { t } = useApp();
  return (
    <CopyChipView
      value={value}
      label={label ?? t("common.copy")}
      copiedLabel={t("common.copied")}
      errorLabel={t("common.error")}
    />
  );
}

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
  return (
    <ConfirmDialogView
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      body={body}
      confirmLabel={confirmLabel}
      cancelLabel={t("common.cancel")}
      confirmHint={t("common.confirm")}
      onConfirm={onConfirm}
      {...(destructive ? { destructive } : {})}
      {...(requireText ? { requireText } : {})}
    />
  );
}

export function AdminSheet({
  label,
  onClose,
  children,
}: {
  label?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const app = useApp();
  return (
    <AdminSheetView dir={app.isRtl ? "rtl" : "ltr"} onClose={onClose} {...(label ? { label } : {})}>
      {children}
    </AdminSheetView>
  );
}

export {
  Chip,
  EmptyState,
  Field,
  PageHeader,
  PanelSection,
  ProductGridSkeleton,
  QtyStepper,
  RowsSkeleton,
  SwitchRow,
};
