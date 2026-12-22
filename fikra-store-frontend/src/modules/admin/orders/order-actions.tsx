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
    next,
    order,
    paymentStatuses,
    sendingPdf,
    setCancelDialog,
    setCancelReason,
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

        <OrderCustomer {...{ app, order, paymentStatuses, sendingPdf, setSendingPdf, t }} />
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
    </>
  );
}
