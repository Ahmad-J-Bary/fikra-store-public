import { createFileRoute, Link } from "@tanstack/react-router";
import { CustomerOrderDetail } from "@/modules/storefront/components/CustomerOrderDetail";
import { useApp } from "@/shared/lib/app-state";
import { EmptyState } from "@/shared/kit";

export const Route = createFileRoute("/_store/account/orders/$orderNo")({
  head: () => ({ meta: [{ title: "تفاصيل الطلب | متجر فكرة" }] }),
  validateSearch: (search: Record<string, unknown>): { placed?: boolean } => {
    const raw = search["placed"];
    if (raw === "1" || raw === true) return { placed: true };
    return {};
  },
  component: CustomerOrderPage,
});

function CustomerOrderPage() {
  const { orderNo } = Route.useParams();
  const { placed } = Route.useSearch();
  const app = useApp();
  const { t } = app;
  const order = app.orders.find((item) => item.no === orderNo);

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <EmptyState
          title={t("account.noOrders")}
          body={t("account.noOrdersBody")}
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

  return <CustomerOrderDetail order={order} {...(placed ? { placed: true } : {})} />;
}