// @ts-nocheck
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ChevronLeft,
  FileDown,
  FileText,
  MessageCircle,
  MoreHorizontal,
  Phone,
  Printer,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { waLink } from "@/shared/lib/format";
import { sendOrderPdfToWhatsApp } from "@/shared/lib/order-whatsapp";
import {
  nextStatus,
  orderGrandUsd,
  type Currency,
  type OrderStatus,
  type PaymentStatus,
} from "@/shared/lib/mock";
import { DEMO_USD_TO_SYP } from "@/shared/lib/store-config";
import { cn } from "@/shared/lib/utils";
import { AdminShell } from "@/modules/admin/AdminShell";
import { InvoiceBadge, StatusBadge } from "@/shared/kit";
import { ProductArt } from "@/modules/storefront/components/ProductArt";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

export function _orderNo_ordersPart2(props: Record<string, any>) {
  const { app, label, order, paymentStatuses, sendingPdf, setIssueDialog, setSendingPdf, t } = props;
  return (
    <>
<div className="grid content-start gap-3 lg:min-h-0 lg:overflow-y-auto lg:pe-1">
          <section className="rounded-3xl border bg-card p-4">
            <h2 className="text-sm font-black">{t("adminOrders.customerCard")}</h2>
            <p className="mt-1 font-bold">{order.customerName}</p>
            <p className="ltr-iso text-sm text-muted-foreground">{order.customerPhone}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={sendingPdf}
                onClick={() => {
                  setSendingPdf(true);
                  void sendOrderPdfToWhatsApp(order, {
                    products: app.products,
                    storeName: app.settings.storeName,
                    logoUrl: app.settings.logo,
                    footerText: app.settings.invoiceFooter,
                    dir: app.isRtl ? "rtl" : "ltr",
                    t,
                    money: (usd: number) => app.money(usd, "USD"),
                    date: (iso: string, withTime?: boolean) => app.date(iso, withTime),
                  })
                    .then((result) => {
                      if (result.sent) toast.success(t("adminOrders.whatsappPdfSent"));
                      else if (!result.configured) {
                        toast.warning(t("adminOrders.whatsappNotConfigured"));
                      } else {
                        toast.error(result.error ?? t("common.error"));
                      }
                    })
                    .catch((error: unknown) =>
                      toast.error(error instanceof Error ? error.message : t("common.error")),
                    )
                    .finally(() => setSendingPdf(false));
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground disabled:opacity-60"
              >
                <FileDown className="size-4" aria-hidden />
                {sendingPdf ? t("invoice.buildingPdf") : t("adminOrders.sendWhatsappPdf")}
              </button>
              <a
                href={waLink(`${t("confirm.whatsappMessage")} ${order.no}`, order.customerPhone)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-success px-3 text-xs font-bold text-on-success"
              >
                <MessageCircle className="size-4" aria-hidden />
                {t("adminOrders.chatWhatsapp")}
              </a>
              <a
                href={`tel:${order.customerPhone.replace(/\s/g, "")}`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border bg-surface px-3 text-xs font-bold"
              >
                <Phone className="size-4" aria-hidden />
                {t("customers.contactCall")}
              </a>
            </div>
            <div className="mt-3 rounded-xl bg-surface-muted p-2.5 text-xs">
              <p className="font-bold">{t("adminOrders.deliveryAddress")}</p>
              <p className="text-muted-foreground">{order.city}</p>
              <p className="text-muted-foreground">{order.address}</p>
            </div>
          </section>

          <section className="rounded-3xl border bg-card p-4">
            <h2 className="text-sm font-black">{t("adminOrders.payment")}</h2>
            <div className="mt-2 grid gap-2">
              <div className="flex flex-wrap gap-1.5">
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
                      "min-h-9 rounded-lg border px-2.5 text-[11px] font-bold",
                      order.paymentStatus === status
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-surface hover:bg-muted",
                    )}
                  >
                    {t(`status.${status}`)}
                  </button>
                ))}
              </div>
              <label className="grid gap-1 text-xs font-bold">
                {t("adminOrders.paymentCurrency")}
                <Select
                  value={order.paymentCurrency}
                  onValueChange={(value) =>
                    app.setPayment(order.no, order.paymentStatus, value as Currency)
                  }
                >
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {app.settings.enabledCurrencies.map((currency) => (
                      <SelectItem key={currency} value={currency}>
                        {t(`currency.${currency}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              {order.paidAt && (
                <p className="text-xs text-muted-foreground">
                  {t("adminOrders.paidAt")}: {app.date(order.paidAt, true)}
                </p>
              )}
            </div>
          </section>

          {(order.couponCode || order.marketerId) && (
            <section className="rounded-3xl border bg-card p-4">
              <h2 className="text-sm font-black">{t("adminOrders.marketerCard")}</h2>
              <dl className="mt-2 grid gap-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">{t("marketer.myCode")}</dt>
                  <dd className="ltr-iso font-bold">{order.couponCode ?? "—"}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">{t("adminOrders.colCoupon")}</dt>
                  <dd className="ltr-iso font-bold">−{app.money(order.couponDiscountUsd ?? 0)}</dd>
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
                    {t(
                      order.commissionStatus === "pending"
                        ? "status.commissionPending"
                        : order.commissionStatus === "earned"
                          ? "status.commissionEarned"
                          : order.commissionStatus === "paid"
                            ? "status.commissionPaid"
                            : order.commissionStatus === "void"
                              ? "status.commissionVoid"
                              : "status.commissionNone",
                    )}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          <section className="rounded-3xl border bg-card p-4">
            <h2 className="text-sm font-black">{t("adminOrders.invoiceCard")}</h2>
            {order.invoice ? (
              <div className="mt-2 grid gap-2">
                <InvoiceBadge order={order} />
                <Link
                  to="/admin/invoices/$orderNo"
                  params={{ orderNo: order.no }}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border bg-surface px-3 text-xs font-bold hover:bg-muted"
                >
                  <FileText className="size-4" aria-hidden />
                  {t("adminOrders.viewInvoice")}
                </Link>
              </div>
            ) : (
              <div className="mt-2 grid gap-2">
                <p className="text-xs text-muted-foreground">{t("status.invoiceNotIssued")}</p>
                <Button onClick={() => setIssueDialog(true)} className="h-10 rounded-xl font-bold">
                  <FileText className="size-4" aria-hidden />
                  {t("adminOrders.issueInvoice")}
                </Button>
              </div>
            )}
          </section>
        </div>
    </>
  );
}
