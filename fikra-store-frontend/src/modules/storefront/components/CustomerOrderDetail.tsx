import { AppLink } from "@/shared/navigation";
import { Check, FileText, MessageCircle, X } from "lucide-react";
import { OrderStatusTimeline } from "@/modules/storefront/components/order-status-timeline";
import { useApp } from "@/shared/lib/app-state";
import { waLink } from "@/shared/lib/format";
import {
  orderDiscountUsd,
  orderGrandUsd,
  orderPersonalDiscount,
  orderTotalUsd,
  type Order,
} from "@/shared/lib/mock";
import { orderTrackUrl } from "@/shared/lib/order-track-url";
import { Money, PaymentBadge, StatusBadge } from "@/shared/kit";
import { ProductArt } from "@/modules/storefront/components/ProductArt";
import { customerOrderNotice } from "@/shared/lib/customer-order-notice";
import { cn } from "@/shared/lib/utils";

export function CustomerOrderDetail({ order }: { order: Order }) {
  const app = useApp();
  const { t } = app;
  const trackUrl = orderTrackUrl(order.no);
  const hasInvoice = Boolean(order.invoice || order.invoicePdfToken);
  const pdfReady = Boolean(order.invoicePdfReady);
  const notice = customerOrderNotice(order.status);
  const cancelled = order.status === "cancelled";

  return (
    <div className="mx-auto max-w-3xl px-4 pt-5 pb-8">
      <section
        className={cn(
          "mb-4 grid gap-2 rounded-2xl border p-4",
          cancelled
            ? "border-danger/30 bg-danger-soft/30"
            : "border-success/30 bg-success-soft/30",
        )}
      >
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-full",
              cancelled ? "bg-danger text-on-danger" : "bg-success text-on-success",
            )}
          >
            {cancelled ? (
              <X className="size-5" aria-hidden />
            ) : (
              <Check className="size-5" aria-hidden />
            )}
          </span>
          <div className="min-w-0 flex-1 grid gap-1">
            <h2 className="text-base font-black">{t(notice.titleKey)}</h2>
            <p className="text-xs text-muted-foreground">{t(notice.bodyKey)}</p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-black">
          {t("invoice.orderNo")} <span className="ltr-iso tabular-nums">{order.no}</span>
        </h1>
        <StatusBadge status={order.status} />
        <PaymentBadge status={order.paymentStatus} />
      </div>
      <p className="text-xs text-muted-foreground">{app.date(order.createdAt, true)}</p>

      <section className="mt-3 rounded-2xl border bg-card p-4">
        <h2 className="text-sm font-black">{t("account.orderTimeline")}</h2>
        <div className="mt-3">
          <OrderStatusTimeline status={order.status} t={t} />
        </div>
      </section>

      <section className="mt-3 rounded-2xl border bg-card p-4">
        <h2 className="text-sm font-black">{t("invoice.title")}</h2>
        <dl className="mt-2 grid gap-1 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-muted-foreground">{t("invoice.number")}</dt>
            <dd className="font-bold">
              {hasInvoice ? (
                <span className="ltr-iso">{order.invoice?.no ?? order.no}</span>
              ) : (
                t("invoice.notIssued")
              )}
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-muted-foreground">{t("account.paymentStatus")}</dt>
            <dd>
              <PaymentBadge status={order.paymentStatus} />
            </dd>
          </div>
          {hasInvoice ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-muted-foreground">{t("invoice.downloadPdf")}</dt>
              <dd className="text-xs font-bold">
                {pdfReady ? t("invoice.openPdf") : t("invoice.pdfPreparing")}
              </dd>
            </div>
          ) : null}
        </dl>
      </section>

      <section className="mt-3 rounded-3xl border bg-card p-4">
        <h2 className="text-sm font-black">{t("adminOrders.lines")}</h2>
        <ul className="mt-3 grid gap-2">
          {order.lines.map((line) => {
            const product = app.productById(line.productId);
            return (
              <li key={line.productId} className="flex items-center gap-3 rounded-2xl border p-2">
                <span className="size-14 shrink-0 overflow-hidden rounded-xl">
                  {product ? (
                    <ProductArt product={product} className="size-full" iconClass="size-6" />
                  ) : (
                    <span className="block size-full bg-surface-muted" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-bold">{line.name.ar}</p>
                  <p className="text-xs text-muted-foreground">
                    <span className="ltr-iso tabular-nums">{line.qty}</span> ×{" "}
                    <Money
                      usd={line.unitUsd}
                      currency={order.paymentCurrency}
                      rate={order.paymentRate}
                    />
                    {line.discountPct > 0 && (
                      <>
                        {" · "}
                        <span className="ltr-iso tabular-nums">-{line.discountPct}%</span>
                      </>
                    )}
                  </p>
                </div>
                <span className="text-sm font-extrabold tabular-nums">
                  <Money
                    usd={line.unitUsd * line.qty}
                    currency={order.paymentCurrency}
                    rate={order.paymentRate}
                  />
                </span>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 grid gap-1.5 rounded-2xl bg-surface-muted p-3 text-sm font-bold">
          {orderDiscountUsd(order) > 0 && (
            <>
              <div className="flex items-center justify-between gap-2">
                <span>{t("cart.subtotal")}</span>
                <Money
                  usd={orderTotalUsd(order)}
                  currency={order.paymentCurrency}
                  rate={order.paymentRate}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-success">
                <span>
                  {orderPersonalDiscount(order)
                    ? t("coupon.personalLine", { pct: order.personalDiscountPct ?? 0 })
                    : t("coupon.discountLine", { code: order.couponCode ?? "" })}
                </span>
                <Money
                  usd={orderDiscountUsd(order)}
                  currency={order.paymentCurrency}
                  rate={order.paymentRate}
                  minus
                />
              </div>
            </>
          )}
          <div className="flex items-center justify-between gap-2">
            <span>{t("common.total")}</span>
            <span className="text-lg font-black tabular-nums">
              <Money
                usd={orderGrandUsd(order)}
                currency={order.paymentCurrency}
                rate={order.paymentRate}
              />
            </span>
          </div>
        </div>
        {order.note && (
          <p className="mt-2 rounded-xl border p-2 text-xs">
            <span className="font-bold">{t("cart.orderNote")}:</span> {order.note}
          </p>
        )}
      </section>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {hasInvoice ? (
          <AppLink
            href={`/invoice/${order.no}`}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border bg-surface font-bold hover:bg-muted"
          >
            <FileText className="size-4" aria-hidden />
            {pdfReady ? t("invoice.customerView") : t("invoice.pdfPreparing")}
          </AppLink>
        ) : (
          <span className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-muted px-4 text-sm font-bold text-muted-foreground">
            {t("invoice.notIssued")}
          </span>
        )}
        <a
          href={waLink(`${t("confirm.whatsappMessage")} ${order.no}\n${trackUrl}`, app.settings.whatsapp)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-success px-4 font-bold text-on-success"
        >
          <MessageCircle className="size-4" aria-hidden />
          {t("account.contactStore")}
        </a>
      </div>
    </div>
  );
}