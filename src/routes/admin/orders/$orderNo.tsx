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
import { useApp } from "@/lib/app-state";
import { waLink } from "@/lib/format";
import { sendOrderPdfToWhatsApp } from "@/lib/order-whatsapp";
import {
  nextStatus,
  orderGrandUsd,
  type Currency,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/mock";
import { DEMO_USD_TO_SYP } from "@/lib/store-config";
import { cn } from "@/lib/utils";
import { AdminShell } from "@/components/admin/AdminShell";
import { InvoiceBadge, StatusBadge } from "@/components/kit";
import { ProductArt } from "@/components/store/ProductArt";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
  const [issueCurrency, setIssueCurrency] = useState<Currency>("SYP");
  const [issueRate, setIssueRate] = useState(String(DEMO_USD_TO_SYP));
  const [notes, setNotes] = useState(order?.internalNotes ?? "");
  const [sendingPdf, setSendingPdf] = useState(false);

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
  const converted =
    issueCurrency === "SYP" ? total * (Number(issueRate) || DEMO_USD_TO_SYP) : total;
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
      <div className="grid shrink-0 gap-3">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-3">
          <StatusBadge status={order.status} />
          <span className="text-xs text-muted-foreground">
            {t("adminOrders.created")}: {app.date(order.createdAt, true)}
          </span>
          <span className="ltr-iso ms-auto text-2xl font-black">{app.money(total)}</span>
        </div>
      </div>

      <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <div className="flex min-w-0 shrink-0 flex-col lg:min-h-0 lg:shrink">
          <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-card lg:flex-1">
            <div className="max-h-[60vh] overflow-auto lg:max-h-none lg:min-h-0 lg:flex-1">
              <table className="admin-table sticky-head w-full min-w-[520px] text-sm">
                <thead className="bg-surface-muted text-xs text-muted-foreground">
                  <tr>
                    {[
                      t("invoice.item"),
                      t("invoice.barcode"),
                      t("invoice.qty"),
                      t("invoice.unit"),
                      t("common.discount"),
                      t("invoice.lineTotal"),
                    ].map((label) => (
                      <th key={label} className="px-3 py-2.5 text-start font-bold">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {order.lines.map((line) => {
                    const product = app.productById(line.productId);
                    return (
                      <tr
                        key={line.productId}
                        className="border-t transition hover:bg-surface-muted/60"
                      >
                        <td className="px-3 py-2.5">
                          <span className="flex items-center gap-2">
                            <span className="size-9 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
                              {product?.hues[0] !== undefined && product && (
                                <ProductArt
                                  product={product}
                                  className="size-full"
                                  iconClass="size-4"
                                />
                              )}
                            </span>
                            <span className="line-clamp-2 font-bold">{line.name[app.lang]}</span>
                          </span>
                        </td>
                        <td className="ltr-iso px-3 py-2.5 text-xs">{product?.barcode ?? "—"}</td>
                        <td className="ltr-iso px-3 py-2.5">{line.qty}</td>
                        <td className="ltr-iso px-3 py-2.5">{app.money(line.unitUsd)}</td>
                        <td className="ltr-iso px-3 py-2.5">
                          {line.discountPct > 0 ? `-${line.discountPct}%` : "—"}
                        </td>
                        <td className="ltr-iso px-3 py-2.5 font-bold">
                          {app.money(line.unitUsd * line.qty)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="grid gap-1.5 border-t bg-surface-muted px-3 py-2.5 text-sm font-bold">
              {Boolean(order.couponDiscountUsd && order.couponDiscountUsd > 0) && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span>{t("cart.subtotal")}</span>
                    <span className="ltr-iso">
                      {app.money(
                        order.lines.reduce((sum, line) => sum + line.unitUsd * line.qty, 0),
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-success">
                    <span>{t("coupon.discountLine", { code: order.couponCode ?? "" })}</span>
                    <span className="ltr-iso">−{app.money(order.couponDiscountUsd ?? 0)}</span>
                  </div>
                </>
              )}
              <div className="flex items-center justify-between gap-2">
                <span>{t("common.total")}</span>
                <span className="ltr-iso text-lg font-black">{app.money(total)}</span>
              </div>
            </div>
            {order.note && (
              <p className="m-3 rounded-xl border p-2.5 text-xs">
                <span className="font-bold">{t("adminOrders.customerNote")}:</span> {order.note}
              </p>
            )}
          </section>
        </div>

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
                app.issueInvoice(order.no, issueCurrency, Number(issueRate) || DEMO_USD_TO_SYP);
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
    </AdminShell>
  );
}
