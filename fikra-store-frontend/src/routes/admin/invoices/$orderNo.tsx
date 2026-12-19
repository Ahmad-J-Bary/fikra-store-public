import { createFileRoute } from "@tanstack/react-router";
import { useApp } from "@/shared/lib/app-state";
import { InvoiceSheet } from "@/modules/invoice/InvoiceSheet";
import { AdminShell } from "@/modules/admin/AdminShell";
import { EmptyState } from "@/shared/kit";

export const Route = createFileRoute("/admin/invoices/$orderNo")({
  head: () => ({ meta: [{ title: "فاتورة الطلب | إدارة المتجر" }] }),
  component: AdminInvoicePage,
});

function AdminInvoicePage() {
  const { orderNo } = Route.useParams();
  const app = useApp();
  const order = app.orders.find((item) => item.no === orderNo);

  if (!order) {
    return (
      <AdminShell title={app.t("invoice.title")} description={app.t("invoice.notIssued")}>
        <EmptyState title={app.t("invoice.notIssued")} body={app.t("invoice.locked")} />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title={`${app.t("invoice.title")} ${order.no}`}
      description={app.t("invoice.locked")}
      wide
    >
      <div className="mx-auto max-w-4xl">
        <InvoiceSheet order={order} backTo={`/admin/orders/${order.no}`} showBarcode />
      </div>
    </AdminShell>
  );
}
