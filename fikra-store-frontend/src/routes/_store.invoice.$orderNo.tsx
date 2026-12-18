import { createFileRoute } from "@tanstack/react-router";
import { useApp } from "@/lib/app-state";
import { EmptyState } from "@/components/kit";
import { InvoiceSheet } from "@/components/InvoiceSheet";

export const Route = createFileRoute("/_store/invoice/$orderNo")({
  head: () => ({ meta: [{ title: "فاتورة | متجر فكرة" }] }),
  component: CustomerInvoicePage,
});

function CustomerInvoicePage() {
  const { orderNo } = Route.useParams();
  const app = useApp();
  const order = app.orders.find((item) => item.no === orderNo);
  const { t } = app;

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <EmptyState title={t("invoice.notIssued")} body={t("product.notFoundBody")} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pt-5 pb-8">
      <InvoiceSheet order={order} backTo={`/account/orders/${order.no}`} showBarcode />
    </div>
  );
}
