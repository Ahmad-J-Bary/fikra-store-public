import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronLeft, MessageCircle, PackageCheck, ShoppingBag, Truck } from "lucide-react";
import { OrderWhatsAppHandoff } from "@/modules/invoice/OrderWhatsAppHandoff";
import { useApp } from "@/shared/lib/app-state";
import { CopyChip, EmptyState } from "@/shared/kit";

export const Route = createFileRoute("/_store/order-confirmation/$orderNo")({
  head: () => ({ meta: [{ title: "تم استلام الطلب | متجر فكرة" }] }),
  component: ConfirmationPage,
});

function ConfirmationPage() {
  const { orderNo } = Route.useParams();
  const app = useApp();
  const { t } = app;
  const order = app.orders.find((item) => item.no === orderNo);

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <EmptyState
          title={t("product.notFoundTitle")}
          body={t("product.notFoundBody")}
          action={
            <Link
              to="/shop"
              className="min-h-11 rounded-2xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
            >
              {t("store.shopAll")}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pt-8">
      <div className="grid justify-items-center gap-3 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-success text-on-success shadow-lift">
          <Check className="size-8" aria-hidden />
        </span>
        <h1 className="text-2xl font-black tracking-tight md:text-3xl">{t("confirm.title")}</h1>
        <p className="max-w-md text-sm text-muted-foreground">{t("confirm.body")}</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">{t("confirm.orderNo")}</span>
          <CopyChip value={order.no} label={t("confirm.orderNo")} />
          <span className="rounded-full bg-warning-soft px-2.5 py-1 text-xs font-bold text-warning">
            {t("confirm.awaiting")}
          </span>
        </div>
      </div>

      <section className="mt-6 rounded-3xl border bg-card p-4">
        <h2 className="text-sm font-black">{t("confirm.title")}</h2>
        <ol className="mt-3 grid gap-3">
          {[
            { Icon: MessageCircle, title: t("confirm.next1Title"), body: t("confirm.next1Body") },
            { Icon: PackageCheck, title: t("confirm.next2Title"), body: t("confirm.next2Body") },
            { Icon: Truck, title: t("confirm.next3Title"), body: t("confirm.next3Body") },
          ].map(({ Icon, title, body }, index) => (
            <li key={title} className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-xs font-black">
                {index + 1}
              </span>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold">
                  <Icon className="size-4 text-muted-foreground" aria-hidden />
                  {title}
                </p>
                <p className="text-xs text-muted-foreground">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <OrderWhatsAppHandoff order={order} />

      <div className="mt-4 grid gap-2">
        {app.marketerSignedIn ? (
          <Link
            to="/invoice/$orderNo"
            params={{ orderNo: order.no }}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border bg-surface font-bold hover:bg-muted"
          >
            <ShoppingBag className="size-4" aria-hidden />
            {t("invoice.title")}
            <ChevronLeft className="size-4" aria-hidden />
          </Link>
        ) : (
          <Link
            to="/account"
            search={{ tab: "orders" }}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border bg-surface font-bold hover:bg-muted"
          >
            <ShoppingBag className="size-4" aria-hidden />
            {t("confirm.myOrders")}
            <ChevronLeft className="size-4" aria-hidden />
          </Link>
        )}
      </div>
    </div>
  );
}
