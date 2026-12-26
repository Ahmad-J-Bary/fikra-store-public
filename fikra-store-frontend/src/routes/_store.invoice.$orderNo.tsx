import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { api } from "@/shared/lib/api";
import { EmptyState } from "@/shared/kit";
import { PurchaseInvoice } from "@/modules/invoice/PurchaseInvoice";
import { downloadInvoicePdf } from "@/modules/invoice/invoice-pdf";
import { formatOrderMoney } from "@/shared/lib/format";
import { invoiceLogoUrl, purchaseInvoiceModel } from "@/modules/invoice/purchase-invoice-model";
import { invoiceShareUrl } from "@/shared/lib/invoice-link";
import type { Order } from "@/shared/lib/mock";
import { persistPlacedOrder } from "@/app/contexts/persistence";
import { Button } from "@/shared/ui/button";

export const Route = createFileRoute("/_store/invoice/$orderNo")({
  validateSearch: (search: Record<string, unknown>): { k?: string } => {
    const key = search["k"];
    return typeof key === "string" && key ? { k: key } : {};
  },
  head: () => ({ meta: [{ title: "فاتورة | متجر فكرة" }] }),
  component: CustomerInvoicePage,
});

function CustomerInvoicePage() {
  const { orderNo } = Route.useParams();
  const { k } = Route.useSearch();
  const app = useApp();
  const local = app.orders.find((item) => item.no === orderNo);
  const [order, setOrder] = useState<Order | undefined>(local);
  const [loading, setLoading] = useState(!local);
  const [pdfBusy, setPdfBusy] = useState(false);
  const { t } = app;

  useEffect(() => {
    if (local) {
      setOrder(local);
      setLoading(false);
      return;
    }
    // Marketer cookies keep role guest, so wait until the session check finishes.
    if (!k && !app.sessionChecked) return;
    let cancelled = false;
    const load = async () => {
      try {
        const next = k
          ? await api.publicInvoice(k)
          : app.role === "admin"
            ? (await api.adminOrders()).find((item) => item.no === orderNo)
            : app.role === "customer" || app.marketerSignedIn
              ? await api.myOrder(orderNo)
              : undefined;
        if (cancelled) return;
        if (next && next.no === orderNo) {
          persistPlacedOrder(next);
          setOrder(next);
        } else {
          setOrder(undefined);
        }
      } catch {
        if (!cancelled) setOrder(undefined);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [local, k, orderNo, app.role, app.marketerSignedIn, app.sessionChecked]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <EmptyState title={t("invoice.title")} body={t("invoice.buildingPdf")} />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <EmptyState title={t("invoice.notIssued")} body={t("product.notFoundBody")} />
      </div>
    );
  }

  const model = purchaseInvoiceModel(
    order,
    app.products,
    (usd) => formatOrderMoney(usd, order.paymentCurrency, order.paymentRate),
    (iso) => app.date(iso),
    app.settings.storeName,
    invoiceLogoUrl(app.settings.logo),
    order.paymentCurrency,
  );
  const pdfUrl = order.invoicePdfReady ? invoiceShareUrl(order) : "";

  return (
    <div className="mx-auto max-w-4xl px-4 pt-5 pb-8">
      <div className="mb-3 flex flex-wrap items-center justify-end gap-2" data-chrome>
        {pdfUrl ? (
          <a
            href={pdfUrl}
            className="inline-flex min-h-10 items-center rounded-xl border bg-surface px-4 text-sm font-bold hover:bg-muted"
          >
            {t("invoice.openPdf")}
          </a>
        ) : null}
        <Button
          type="button"
          variant="outline"
          disabled={pdfBusy}
          onClick={() => {
            setPdfBusy(true);
            void downloadInvoicePdf(model)
              .catch(() => toast.error(t("common.error")))
              .finally(() => setPdfBusy(false));
          }}
        >
          {pdfBusy ? t("invoice.buildingPdf") : t("invoice.downloadPdf")}
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg bg-white shadow-card">
        <PurchaseInvoice model={model} />
      </div>
    </div>
  );
}
