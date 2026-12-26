import { ChevronDown, ChevronLeft, FileText, MessageCircle, ShoppingBag, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FittedPurchaseInvoice } from "@/modules/invoice/FittedPurchaseInvoice";
import { downloadInvoicePdf } from "@/modules/invoice/invoice-pdf";
import { invoiceLogoUrl, purchaseInvoiceModel } from "@/modules/invoice/purchase-invoice-model";
import { RecordPanelShell } from "@/modules/admin/record-panel-shell";
import { useApp } from "@/shared/lib/app-state";
import { formatAmount, formatOrderMoney, waLink } from "@/shared/lib/format";
import { nextStatus, type Order, type OrderStatus, type PaymentStatus } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { InvoiceBadge, StatusBadge } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/shared/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

const statusButton: Partial<Record<OrderStatus, string>> = {
  new: "adminOrders.confirmOrder",
  confirmed: "adminOrders.markCompleted",
};

const paymentStatuses: PaymentStatus[] = ["unpaid", "paid", "refundedOutside"];

function commissionLabel(status: string | undefined) {
  switch (status) {
    case "pending":
      return "status.commissionPending";
    case "earned":
      return "status.commissionEarned";
    case "paid":
      return "status.commissionPaid";
    case "void":
      return "status.commissionVoid";
    default:
      return "status.commissionNone";
  }
}

export function OrderPanel({
  order,
  invoiceOpen,
  onInvoiceOpenChange,
  onClose,
}: {
  order: Order;
  invoiceOpen: boolean;
  onInvoiceOpenChange: (open: boolean) => void;
  onClose: () => void;
}) {
  const app = useApp();
  const { t } = app;
  const next = nextStatus[order.status];
  const [statusDialog, setStatusDialog] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [cancelDialog, setCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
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

  return (
    <RecordPanelShell
      label={t("adminOrders.panelTitle")}
      icon={<ShoppingBag className="size-3.5" aria-hidden />}
      title={`${order.no}`}
      closeLabel={t("dock.close")}
      onClose={onClose}
      bodyClassName="min-h-0 flex-1 overflow-y-auto py-3.5 pb-5 [scrollbar-width:none] md:py-3 [&::-webkit-scrollbar]:hidden"
      footer={
        <>
          {order.status !== "cancelled" && order.status !== "completed" ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelDialog(true)}
              className="h-11 min-h-11 rounded-xl px-3 text-xs font-bold text-danger md:h-10"
            >
              <XCircle className="size-4" aria-hidden />
              {t("adminOrders.cancelOrder")}
            </Button>
          ) : null}
          {next ? (
            <Button
              type="button"
              onClick={() => setStatusDialog(true)}
              className="ms-auto h-11 min-h-11 rounded-xl px-4 text-xs font-extrabold md:h-10"
            >
              {t(statusButton[order.status] ?? "adminOrders.confirmOrder")}
            </Button>
          ) : null}
        </>
      }
    >
      <div className="flex min-h-full flex-col gap-3">
        {(order.personalDiscountUsd ?? 0) > 0 ? (
          <section className="mx-3.5 rounded-2xl border bg-card p-3 md:mx-3">
            <h2 className="text-sm font-black">{t("coupon.personalRow")}</h2>
            <p className="mt-2 text-xs font-bold">
              {t("coupon.personalLine", { pct: order.personalDiscountPct ?? 0 })} — −
              {formatOrderMoney(
                order.personalDiscountUsd ?? 0,
                order.paymentCurrency,
                order.paymentRate,
              )}
            </p>
          </section>
        ) : null}

        {order.couponCode || order.marketerId ? (
          <section className="mx-3.5 rounded-2xl border bg-card p-3 md:mx-3">
            <h2 className="text-sm font-black">{t("adminOrders.marketerCard")}</h2>
            <dl className="mt-2 grid gap-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">{t("marketer.myCode")}</dt>
                <dd className="ltr-iso font-bold">{order.couponCode ?? "—"}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">{t("adminOrders.colCoupon")}</dt>
                <dd className="ltr-iso font-bold">
                  −
                  {formatOrderMoney(
                    order.couponDiscountUsd ?? 0,
                    order.paymentCurrency,
                    order.paymentRate,
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">{t("adminOrders.colMarketer")}</dt>
                <dd className="font-bold">{order.marketerName ?? t("adminOrders.noMarketer")}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">{t("marketer.myCommission")}</dt>
                <dd className="ltr-iso font-bold">
                  {order.commissionPct ?? 0}% — {app.money(order.commissionUsd ?? 0)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">{t("adminOrders.commissionStatus")}</dt>
                <dd className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold">
                  {t(commissionLabel(order.commissionStatus))}
                </dd>
              </div>
            </dl>
          </section>
        ) : null}

        <Collapsible
          open={invoiceOpen}
          onOpenChange={onInvoiceOpenChange}
          className="overflow-hidden border-y bg-card"
        >
          <CollapsibleTrigger
            className="flex min-h-12 w-full items-center justify-between gap-2 px-3.5 py-3 text-start md:px-3"
            aria-label={invoiceOpen ? t("cart.hideInvoice") : t("cart.invoiceTitle")}
          >
            <span className="inline-flex items-center gap-2 text-sm font-black">
              <FileText className="size-4" aria-hidden />
              {t("cart.invoiceTitle")}
            </span>
            <ChevronDown
              className={cn("size-4 shrink-0 transition-transform", invoiceOpen && "rotate-180")}
              aria-hidden
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="grid gap-3 border-t pb-3 pt-3">
            {order.invoice ? (
              <div className="px-3.5 md:px-3">
                <InvoiceBadge order={order} />
              </div>
            ) : null}
            <FittedPurchaseInvoice model={invoiceModel} dense />
            <div className="grid gap-3 px-3.5 md:px-3">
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
          </CollapsibleContent>
        </Collapsible>

        <section className="mx-3.5 mt-auto grid gap-2 rounded-2xl border bg-card p-3 md:mx-3">
          <h2 className="text-sm font-black">{t("adminOrders.payment")}</h2>
          <div className="grid gap-2">
            {paymentStatuses.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  app.setPayment(order.no, status);
                  toast.success(t("common.done"));
                }}
                aria-pressed={order.paymentStatus === status}
                className={cn(
                  "min-h-11 rounded-xl border px-3 text-sm font-bold",
                  order.paymentStatus === status
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-surface hover:bg-muted",
                )}
              >
                {t(`status.${status}`)}
              </button>
            ))}
          </div>
          {order.paidAt ? (
            <p className="text-xs text-muted-foreground">
              {t("adminOrders.paidAt")}: {app.date(order.paidAt, true)}
            </p>
          ) : null}
        </section>

        <a
          href={waLink(`${t("confirm.whatsappMessage")} ${order.no}`, order.customerPhone)}
          target="_blank"
          rel="noreferrer"
          className="mx-3.5 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-success px-3 text-xs font-bold text-on-success md:mx-3"
        >
          <MessageCircle className="size-4" aria-hidden />
          {t("adminOrders.chatWhatsapp")}
        </a>
      </div>

      <Dialog open={statusDialog} onOpenChange={setStatusDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("adminOrders.changeStatus")}</DialogTitle>
            <DialogDescription>{t("adminOrders.changeStatusBody")}</DialogDescription>
          </DialogHeader>
          {next ? (
            <div className="flex items-center gap-2 rounded-xl bg-surface-muted p-3 text-sm">
              <StatusBadge status={order.status} />
              <ChevronLeft className="size-4" aria-hidden />
              <StatusBadge status={next} />
            </div>
          ) : null}
          <label className="grid gap-1 text-xs font-bold">
            {t("adminOrders.statusNote")}
            <Textarea
              value={statusNote}
              onChange={(event) => setStatusNote(event.target.value)}
              rows={2}
            />
          </label>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setStatusDialog(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              onClick={() => {
                if (!next) return;
                app.updateOrderStatus(order.no, next, statusNote.trim() || undefined);
                setStatusNote("");
                setStatusDialog(false);
                toast.success(t("common.done"));
              }}
            >
              {t("common.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={cancelDialog} onOpenChange={setCancelDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("adminOrders.cancelOrder")}</DialogTitle>
            <DialogDescription>{t("adminOrders.changeStatusBody")}</DialogDescription>
          </DialogHeader>
          <label className="grid gap-1 text-xs font-bold">
            {t("adminOrders.cancelReason")}
            <Input
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
              className="h-11"
            />
          </label>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCancelDialog(false)}>
              {t("common.back")}
            </Button>
            <Button
              variant="destructive"
              disabled={!cancelReason.trim()}
              onClick={() => {
                app.updateOrderStatus(order.no, "cancelled", cancelReason.trim());
                setCancelDialog(false);
                setCancelReason("");
                toast.success(t("common.done"));
              }}
            >
              {t("adminOrders.cancelOrder")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </RecordPanelShell>
  );
}
