import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, FileText, MessageCircle } from "lucide-react";
import { useApp } from "@/lib/app-state";
import { waLink } from "@/lib/format";
import { orderTotalUsd } from "@/lib/mock";
import { EmptyState, PaymentBadge, StatusBadge } from "@/components/kit";
import { ProductArt } from "@/components/store/ProductArt";

export const Route = createFileRoute("/_store/account/orders/$orderNo")({
  head: () => ({ meta: [{ title: "تفاصيل الطلب | متجر فكرة" }] }),
  component: CustomerOrderPage,
});

function CustomerOrderPage() {
  const { orderNo } = Route.useParams();
  const app = useApp();
  const { t } = app;
  const order = app.orders.find((item) => item.no === orderNo);

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <EmptyState title={t("account.noOrders")} body={t("account.noOrdersBody")} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pt-5">
      <nav
        aria-label={t("content.home")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/account" search={{ tab: "profile" }} className="hover:text-foreground">
          {t("account.title")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <Link to="/account" search={{ tab: "orders" }} className="hover:text-foreground">
          {t("account.orders")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="ltr-iso font-bold text-foreground">{order.no}</span>
      </nav>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-black">
          {t("invoice.orderNo")} <span className="ltr-iso">{order.no}</span>
        </h1>
        <StatusBadge status={order.status} />
        <PaymentBadge status={order.paymentStatus} />
      </div>
      <p className="text-xs text-muted-foreground">{app.date(order.createdAt, true)}</p>

      <section className="mt-4 rounded-3xl border bg-card p-4">
        <h2 className="text-sm font-black">{t("adminOrders.timeline")}</h2>
        <ol className="mt-3 grid gap-3">
          {order.timeline.map((entry) => (
            <li key={entry.id} className="flex gap-3">
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden />
              <div>
                <p className="text-sm font-bold">{entry.label[app.lang]}</p>
                <p className="text-xs text-muted-foreground">
                  {entry.actor[app.lang]} — {app.date(entry.at, true)}
                </p>
              </div>
            </li>
          ))}
        </ol>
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
                  <p className="line-clamp-2 text-sm font-bold">{line.name[app.lang]}</p>
                  <p className="ltr-iso text-xs text-muted-foreground">
                    {line.qty} × {app.money(line.unitUsd)}
                    {line.discountPct > 0 && ` · -${line.discountPct}%`}
                  </p>
                </div>
                <span className="ltr-iso text-sm font-extrabold">
                  {app.money(line.unitUsd * line.qty)}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-surface-muted p-3 text-sm font-bold">
          <span>{t("common.total")}</span>
          <span className="ltr-iso text-lg font-black">{app.money(orderTotalUsd(order))}</span>
        </div>
        {order.note && (
          <p className="mt-2 rounded-xl border p-2 text-xs">
            <span className="font-bold">{t("cart.orderNote")}:</span> {order.note}
          </p>
        )}
      </section>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {order.invoice ? (
          <Link
            to="/invoice/$orderNo"
            params={{ orderNo: order.no }}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border bg-surface font-bold hover:bg-muted"
          >
            <FileText className="size-4" aria-hidden />
            {t("invoice.customerView")}
          </Link>
        ) : (
          <span className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-muted px-4 text-sm font-bold text-muted-foreground">
            {t("invoice.notIssued")}
          </span>
        )}
        <a
          href={waLink(`${t("confirm.whatsappMessage")} ${order.no}`)}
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
