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
import { formatOrderMoney, waLink } from "@/shared/lib/format";
import { sendOrderPdfToWhatsApp } from "@/shared/lib/order-whatsapp";
import {
  nextStatus,
  orderGrandUsd,
  type Currency,
  type OrderStatus,
  type PaymentStatus,
} from "@/shared/lib/mock";
import { USD_TO_SYP } from "@/shared/lib/store-config";
import { cn } from "@/shared/lib/utils";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

import { OrderLines } from "./order-lines";
import { OrderCustomer } from "./order-customer";

export function OrderActions(props: Record<string, any>) {
  const {
    app,
    cancelDialog,
    cancelReason,
    converted,
    issueCurrency,
    issueDialog,
    issueRate,
    navigate,
    next,
    order,
    paymentStatuses,
    sendingPdf,
    setCancelDialog,
    setCancelReason,
    setIssueCurrency,
    setIssueDialog,
    setIssueRate,
    setSendingPdf,
    setStatusDialog,
    setStatusNote,
    statusDialog,
    statusNote,
    t,
    total,
  } = props;
  return (
    <>
      <div className="grid shrink-0 gap-3">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-3">
          <StatusBadge status={order.status} />
          <span className="text-xs text-muted-foreground">
            {t("adminOrders.created")}: {app.date(order.createdAt, true)}
          </span>
          <span className="ltr-iso ms-auto text-2xl font-black">
            {formatOrderMoney(total, order.paymentCurrency, order.paymentRate)}
          </span>
        </div>
      </div>

      <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <OrderLines {...{ app, order, t, total }} />

        <OrderCustomer
          {...{ app, order, paymentStatuses, sendingPdf, setIssueDialog, setSendingPdf, t }}
        />
      </div>

      <Dialog open={statusDialog} onOpenChange={setStatusDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("adminOrders.changeStatus")}</DialogTitle>
            <DialogDescription>{t("adminOrders.changeStatusBody")}</DialogDescription>
          </DialogHeader>
          {next && (
            <div className="flex items-center gap-2 rounded-xl bg-surface-muted p-3 text-sm">
              <StatusBadge status={order.status} />
              <ChevronLeft className="size-4" aria-hidden />
              <StatusBadge status={next} />
            </div>
          )}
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
            <span className="text-[11px] font-normal text-muted-foreground">
              {t("adminOrders.cancelReasonPlaceholder")}
            </span>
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

      <Dialog open={issueDialog} onOpenChange={setIssueDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("adminOrders.issueTitle")}</DialogTitle>
            <DialogDescription>{t("adminOrders.issueBody")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <label className="grid gap-1 text-xs font-bold">
              {t("adminOrders.paymentCurrency")}
              <Select
                value={issueCurrency}
                onValueChange={(value) => setIssueCurrency(value as Currency)}
              >
                <SelectTrigger className="h-11" aria-label={t("adminOrders.paymentCurrency")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SYP">{t("currency.SYP")}</SelectItem>
                  <SelectItem value="USD">{t("currency.USD")}</SelectItem>
                </SelectContent>
              </Select>
            </label>
            {issueCurrency === "SYP" && (
              <label className="grid gap-1 text-xs font-bold">
                {t("adminOrders.rateUsed")}
                <Input
                  value={issueRate}
                  onChange={(event) => setIssueRate(event.target.value.replace(/[^\d.]/g, ""))}
                  className="ltr-iso h-11"
                  inputMode="decimal"
                />
                <span className="text-[11px] font-normal text-muted-foreground">
                  {app.date(new Date().toISOString(), true)}
                </span>
              </label>
            )}
            <dl className="grid gap-1 rounded-xl bg-surface-muted p-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">
                  {t("common.total")} ({t("currency.USD")})
                </dt>
                <dd className="ltr-iso font-bold">{app.money(total, "USD")}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">{t("invoice.grandTotal")}</dt>
                <dd className="ltr-iso text-lg font-black">
                  {issueCurrency === "SYP"
                    ? `${new Intl.NumberFormat("en-US").format(Math.round(converted))} ل.س`
                    : `$${converted.toFixed(2)}`}
                </dd>
              </div>
            </dl>
            <p
              role="alert"
              className="rounded-xl bg-warning-soft p-2.5 text-xs font-bold text-warning"
            >
              {t("adminOrders.issueWarning")}
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIssueDialog(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              onClick={() => {
                const rate = Number(issueRate) || USD_TO_SYP;
                if (issueCurrency === "SYP" && !(rate > 0)) {
                  toast.error(t("settings.rateMissing"));
                  return;
                }
                app.issueInvoice(order.no, issueCurrency, rate);
                setIssueDialog(false);
                toast.success(t("adminOrders.issued"));
                void navigate({ to: "/admin/invoices/$orderNo", params: { orderNo: order.no } });
              }}
            >
              {t("adminOrders.issueNow")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
