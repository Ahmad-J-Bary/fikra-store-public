import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CustomerOrderDetail } from "@/modules/storefront/components/CustomerOrderDetail";
import { persistPlacedOrder } from "@/app/contexts/persistence";
import { useApp } from "@/shared/lib/app-state";
import { api } from "@/shared/lib/api";
import { EmptyState, Skeleton } from "@/shared/kit";
import { hasStoreAccount } from "@/shared/lib/store-session";
import type { Order } from "@/shared/lib/mock";

export const Route = createFileRoute("/_store/account/orders/$orderNo")({
  head: () => ({ meta: [{ title: "تفاصيل الطلب | متجر فكرة" }] }),
  component: CustomerOrderPage,
});

function CustomerOrderPage() {
  const { orderNo } = Route.useParams();
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const signedIn = hasStoreAccount(app);
  const cached = app.orders.find((item) => item.no === orderNo);
  const [order, setOrder] = useState<Order | undefined>(cached);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!app.hydrated || !app.sessionChecked) return;
    if (!signedIn) {
      void navigate({
        to: "/login",
        search: { redirect: `/account/orders/${orderNo}` },
      });
    }
  }, [app.hydrated, app.sessionChecked, signedIn, navigate, orderNo]);

  useEffect(() => {
    if (!app.sessionChecked || !signedIn) return;
    let cancelled = false;
    const load = async () => {
      try {
        const next = await api.myOrder(orderNo);
        if (cancelled) return;
        persistPlacedOrder(next);
        setOrder(next);
      } catch {
        if (!cancelled) setOrder((current) => current);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      void load();
    };
    const timer = window.setInterval(tick, 10_000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, [app.sessionChecked, signedIn, orderNo]);

  if (!app.hydrated || !app.sessionChecked || loading || (!signedIn && app.sessionChecked)) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-5">
        <Skeleton className="h-8 w-48" />
        <div className="mt-4 grid gap-3">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </div>
    );
  }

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

  return <CustomerOrderDetail order={order} />;
}
