import { ShoppingBag, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FittedPurchaseInvoice } from "@/modules/invoice/FittedPurchaseInvoice";
import { downloadInvoicePdf } from "@/modules/invoice/invoice-pdf";
import { invoiceLogoUrl, purchaseInvoiceModel } from "@/modules/invoice/purchase-invoice-model";
import { RecordPanelShell } from "@/modules/admin/record-panel-shell";
import { WhatsAppHeaderLink } from "@/modules/admin/whatsapp-header-link";
import { useApp } from "@/shared/lib/app-state";
import { formatAmount, formatOrderMoney } from "@/shared/lib/format";
import { nextStatus, type Order, type OrderStatus, type PaymentStatus } from "@/shared/lib/mock";
import { InvoiceBadge, PaymentBadge } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/dialog";

const statusButton: Partial<Record<OrderStatus, string>> = {
  new: "adminOrders.confirmOrder",
  confirmed: "adminOrders.markCompleted",
};

const paymentChoices: PaymentStatus[] = ["unpaid", "paid"];

export function OrderPanel({ order, onClose }: { order: Order; onClose: () => void }) {
  const app = useApp();
  const { t } = app;
  const next = nextStatus[order.status];
  const [payOpen, setPayOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);

  const currency = order.invoice?.currency ?? order.paymentCurrency;
  const rate = order.invoice?.rate ?? order.paymentRate;
  const invoiceModel = purchaseInvoiceModel(
    order,
    app.products,
    (usd) => formatOrderMoney(usd, currency, rate),
    (iso) => app.date(iso),
    app.settings.storeName,
    invoiceLogoUrl(app.settings.logo),
    currency,
    {
      showBarcode: true,
      currencyLabel: t(`currency.${currency}`),
      ...(rate && rate !== 1
        ? {
            rateLabel: `${t("invoice.rateSnapshot")}: 1 USD = ${formatAmount(rate, "SYP")}`,
          }
        : {}),
    },
  );

  const downloadPdf = () => {
    setPdfBusy(true);
    void downloadInvoicePdf(invoiceModel)
      .catch(() => toast.error(t("common.error")))
      .finally(() => setPdfBusy(false));
  };

  const advance = () => {
    if (!next) return;
    if (next === "completed" && order.paymentStatus !== "paid") {
      toast.error(t("adminOrders.completeNeedsPaid"));
      return;
    }
    void app
      .updateOrderStatus(order.no, next)
      .then(() => toast.success(t("common.done")))
      .catch(() => toast.error(t("common.error")));
  };

  const cancel = () => {
    void app
      .updateOrderStatus(order.no, "cancelled")
      .then(() => toast.success(t("common.done")))
      .catch(() => toast.error(t("common.error")));
  };

  const choosePayment = (status: PaymentStatus) => {
    void app
      .setPayment(order.no, status)
      .then(() => {
        setPayOpen(false);
        toast.success(t("common.done"));
      })
      .catch(() => toast.error(t("common.error")));
  };

  return (
    <RecordPanelShell
      label={t("adminOrders.panelTitle")}
      icon={<ShoppingBag className="size-3.5" aria-hidden />}
      title={`${order.no}`}
      closeLabel={t("dock.close")}
      onClose={onClose}
      headerAction={
        <>
          <button
            type="button"
            onClick={() => setPayOpen(true)}
            aria-label={t("adminOrders.paymentStatus")}
            title={t("adminOrders.paymentStatus")}
            className="grid min-h-10 shrink-0 place-items-center rounded-full px-0.5 md:min-h-7"
          >
            <PaymentBadge status={order.paymentStatus} />
          </button>
          <WhatsAppHeaderLink phone={order.customerPhone} label={t("adminOrders.chatWhatsapp")} />
        </>
      }
      bodyClassName="min-h-0 flex-1 overflow-y-auto py-3.5 pb-5 [scrollbar-width:none] md:py-3 [&::-webkit-scrollbar]:hidden"
      footer={
        <>
          {order.status !== "cancelled" && order.status !== "completed" ? (
            <Button
              type="button"
              variant="outline"
              onClick={cancel}
              className="h-11 min-h-11 rounded-xl px-3 text-xs font-bold text-danger md:h-10"
            >
              <XCircle className="size-4" aria-hidden />
              {t("adminOrders.cancelOrder")}
            </Button>
          ) : null}
          {next ? (
            <Button
              type="button"
              onClick={advance}
              className="ms-auto h-11 min-h-11 rounded-xl px-4 text-xs font-extrabold md:h-10"
            >
              {t(statusButton[order.status] ?? "adminOrders.confirmOrder")}
            </Button>
          ) : null}
        </>
      }
    >
      <div className="grid gap-3">
        {order.invoice ? (
          <div className="px-3.5 md:px-3">
            <InvoiceBadge order={order} />
          </div>
        ) : null}
        <FittedPurchaseInvoice model={invoiceModel} dense />
        <div className="px-3.5 md:px-3">
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full rounded-xl text-sm font-bold"
            disabled={pdfBusy}
            onClick={downloadPdf}
          >
            {pdfBusy ? t("invoice.buildingPdf") : t("invoice.downloadPdf")}
          </Button>
        </div>
      </div>

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("adminOrders.paymentStatus")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            {paymentChoices.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => choosePayment(status)}
                aria-pressed={order.paymentStatus === status}
                className={
                  order.paymentStatus === status
                    ? "min-h-14 w-full rounded-xl border border-primary bg-primary px-3 text-base font-extrabold text-primary-foreground"
                    : "min-h-14 w-full rounded-xl border bg-surface px-3 text-base font-extrabold hover:bg-muted"
                }
              >
                {t(`status.${status}`)}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </RecordPanelShell>
  );
}
