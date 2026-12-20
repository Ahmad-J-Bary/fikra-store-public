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
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { api } from "@/shared/lib/api";
import { waLink } from "@/shared/lib/format";
import { sendOrderPdfToWhatsApp } from "@/shared/lib/order-whatsapp";
import {
  nextStatus,
  orderGrandUsd,
  type Currency,
  type OrderStatus,
  type PaymentStatus,
} from "@/shared/lib/mock";
import { USD_TO_SYP, setUsdToSyp } from "@/shared/lib/store-config";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { OrderLines } from "@/modules/admin/orders/order-lines";
import { OrderCustomer } from "@/modules/admin/orders/order-customer";
import { OrderActions } from "@/modules/admin/orders/order-actions";

export const Route = createFileRoute("/admin/orders/$orderNo")({
  head: () => ({ meta: [{ title: "تفاصيل الطلب | إدارة المتجر" }] }),
  component: AdminOrderDetail,
});

const statusButton: Partial<Record<OrderStatus, string>> = {
  new: "adminOrders.confirmOrder",
  confirmed: "adminOrders.markCompleted",
};

function AdminOrderDetail() {
  const { orderNo } = Route.useParams();
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const order = app.orders.find((item) => item.no === orderNo);

  const [statusDialog, setStatusDialog] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [cancelDialog, setCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [issueDialog, setIssueDialog] = useState(false);
  const [issueCurrency, setIssueCurrency] = useState<Currency>(
    order?.paymentCurrency === "SYP" ? "SYP" : "USD",
  );
  const [issueRate, setIssueRate] = useState(
    order?.paymentRate && order.paymentRate > 0
      ? String(order.paymentRate)
      : USD_TO_SYP > 0
        ? String(USD_TO_SYP)
        : "",
  );
  const [notes, setNotes] = useState(order?.internalNotes ?? "");
  const [sendingPdf, setSendingPdf] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .rate()
      .then((data) => {
        if (cancelled) return;
        setUsdToSyp(data.usdToSyp);
        setIssueRate((current) => current || String(data.usdToSyp));
      })
      .catch(() => {
        /* Keep the last stored rate already shown in the field. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!order) return;
    setIssueCurrency(order.paymentCurrency);
    if (order.paymentRate && order.paymentRate > 0) {
      setIssueRate(String(order.paymentRate));
    }
  }, [order]);

  if (!order) {
    return (
      <AdminShell title={t("adminOrders.title")} description={t("adminOrders.emptyTitle")}>
        <div className="rounded-3xl border bg-card p-8 text-center">
          <p className="font-bold">{t("adminOrders.emptyTitle")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("adminOrders.emptyBody")}</p>
          <Link
            to="/admin/orders"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground"
          >
            {t("adminOrders.title")}
          </Link>
        </div>
      </AdminShell>
    );
  }

  const next = nextStatus[order.status];
  const total = orderGrandUsd(order);
  const converted = issueCurrency === "SYP" ? total * (Number(issueRate) || USD_TO_SYP) : total;
  const paymentStatuses: PaymentStatus[] = ["unpaid", "paid", "refundedOutside"];

  return (
    <AdminShell
      title={`${t("adminOrders.detailTitle")} ${order.no}`}
      description={order.customerName}
      breadcrumb={
        <nav
          aria-label={t("admin.area")}
          className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"
        >
          <Link to="/admin" className="hover:text-foreground">
            {t("admin.navHome")}
          </Link>
          <ChevronLeft className="size-3" aria-hidden />
          <Link to="/admin/orders" className="hover:text-foreground">
            {t("adminOrders.title")}
          </Link>
          <ChevronLeft className="size-3" aria-hidden />
          <span className="ltr-iso font-bold text-foreground">{order.no}</span>
        </nav>
      }
      wide
      fill
      action={
        <div className="flex flex-wrap items-center gap-2">
          {next && (
            <Button
              onClick={() => setStatusDialog(true)}
              className="h-11 rounded-xl font-extrabold"
            >
              {t(statusButton[order.status] ?? "adminOrders.confirmOrder")}
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t("common.more")}
              className="grid size-11 place-items-center rounded-xl border bg-surface hover:bg-muted"
            >
              <MoreHorizontal className="size-5" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                disabled={order.status === "cancelled" || order.status === "completed"}
                onSelect={() => window.setTimeout(() => setCancelDialog(true), 0)}
              >
                <XCircle className="size-4" aria-hidden />
                {t("adminOrders.cancelOrder")}
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/admin/invoices/$orderNo" params={{ orderNo: order.no }}>
                  <Printer className="size-4" aria-hidden />
                  {t("common.print")}
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      }
    >
      <OrderActions
        {...{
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
        }}
      />
    </AdminShell>
  );
}
