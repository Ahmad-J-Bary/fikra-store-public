import { ChevronLeft } from "lucide-react";
import { useState, type MouseEvent } from "react";
import { toast } from "sonner";
import { formatOrderMoney } from "@/shared/lib/format";
import { nextStatus, orderGrandUsd, type Order } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { selectedRecordClass } from "@/modules/admin/record-workspace";
import { EmptyState, PaymentBadge, StatusBadge } from "@/shared/kit";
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
import { OrderRowActions } from "@/modules/admin/orders/order-row-actions";

function openFromRow(event: MouseEvent, open: () => void) {
  const target = event.target as HTMLElement;
  if (target.closest("button, a, input, select, [role='combobox'], [role='menuitem']")) return;
  open();
}

export function OrderTable(props: Record<string, any>) {
  const {
    active,
    app,
    couponFilter,
    dateActive,
    filtered,
    onOpen,
    q,
    selectedNo,
    showStatus,
    t,
    tierFilter,
  } = props;
  const [actionOrder, setActionOrder] = useState<Order | null>(null);
  const [statusDialog, setStatusDialog] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [cancelDialog, setCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const next = actionOrder ? nextStatus[actionOrder.status] : null;

  const openAdvance = (order: Order) => {
    setActionOrder(order);
    setStatusNote("");
    setStatusDialog(true);
  };
  const openCancel = (order: Order) => {
    setActionOrder(order);
    setCancelReason("");
    setCancelDialog(true);
  };

  return (
    <>
      {filtered.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            title={
              q || dateActive || active !== "all" || tierFilter !== "all" || couponFilter !== "all"
                ? t("adminOrders.filteredEmpty")
                : t("adminOrders.emptyTitle")
            }
            body={t("adminOrders.emptyBody")}
          />
        </div>
      ) : (
        <>
          <div className="mt-3 hidden min-h-0 flex-1 overflow-auto rounded-2xl border bg-card md:block">
            <table className="admin-table sticky-head w-full min-w-225 text-sm">
              <thead className="bg-surface-muted text-xs text-muted-foreground">
                <tr>
                  {[
                    t("adminOrders.orderNo"),
                    t("adminOrders.customer"),
                    t("adminOrders.items"),
                    t("adminOrders.total"),
                    ...(showStatus ? [t("adminOrders.status")] : []),
                    t("adminOrders.payment"),
                    t("adminOrders.created"),
                  ].map((label) => (
                    <th key={label} className="px-3 py-2.5 text-start font-bold">
                      {label}
                    </th>
                  ))}
                  <th className="w-10 px-2 py-2.5">
                    <span className="sr-only">{t("common.actions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order: Order) => {
                  const selected = order.no === selectedNo;
                  return (
                    <tr
                      key={order.no}
                      aria-selected={selected}
                      onClick={(event) => openFromRow(event, () => onOpen(order.no))}
                      className={cn(
                        "cursor-pointer border-t transition hover:bg-surface-muted/60",
                        selected && selectedRecordClass,
                      )}
                    >
                      <td className="px-3 py-2.5">
                        <span className="ltr-iso font-black">{order.no}</span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="block font-bold">{order.customerName}</span>
                        <span className="ltr-iso block text-xs text-muted-foreground">
                          {order.customerPhone}
                        </span>
                        {order.couponCode && (
                          <span className="mt-1 inline-block rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-bold text-success">
                            {t("adminOrders.couponBadge")}
                          </span>
                        )}
                      </td>
                      <td className="ltr-iso px-3 py-2.5">
                        {order.lines.reduce((sum: number, line: { qty: number }) => sum + line.qty, 0)}
                      </td>
                      <td className="ltr-iso px-3 py-2.5 font-bold">
                        {formatOrderMoney(
                          orderGrandUsd(order),
                          order.paymentCurrency,
                          order.paymentRate,
                        )}
                      </td>
                      {showStatus && (
                        <td className="px-3 py-2.5">
                          <StatusBadge status={order.status} />
                        </td>
                      )}
                      <td className="px-3 py-2.5">
                        <PaymentBadge status={order.paymentStatus} />
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">
                        {app.date(order.createdAt)}
                      </td>
                      <td className="px-2 py-2.5">
                        <OrderRowActions
                          order={order}
                          t={t}
                          onAdvance={openAdvance}
                          onCancel={openCancel}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="mt-3 grid min-h-0 flex-1 content-start gap-2 overflow-y-auto md:hidden">
            {filtered.map((order: Order) => {
              const selected = order.no === selectedNo;
              return (
                <li key={order.no}>
                  <div
                    onClick={(event) => openFromRow(event, () => onOpen(order.no))}
                    className={cn(
                      "grid w-full cursor-pointer gap-2 rounded-2xl border bg-card p-3 text-start",
                      selected && selectedRecordClass,
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="ltr-iso text-sm font-black">{order.no}</span>
                      {showStatus && <StatusBadge status={order.status} />}
                      <span className="ltr-iso ms-auto text-sm font-extrabold">
                        {formatOrderMoney(
                          orderGrandUsd(order),
                          order.paymentCurrency,
                          order.paymentRate,
                        )}
                      </span>
                      <OrderRowActions
                        order={order}
                        t={t}
                        onAdvance={openAdvance}
                        onCancel={openCancel}
                      />
                    </div>
                    <p className="text-xs">
                      {order.customerName} —{" "}
                      <span className="ltr-iso text-muted-foreground">{order.customerPhone}</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>
                        {order.lines.reduce((sum: number, line: { qty: number }) => sum + line.qty, 0)}{" "}
                        {t("adminOrders.items")}
                      </span>
                      <span aria-hidden>•</span>
                      <span>{app.date(order.createdAt)}</span>
                      <PaymentBadge status={order.paymentStatus} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Dialog
        open={statusDialog}
        onOpenChange={(open) => {
          setStatusDialog(open);
          if (!open) {
            setStatusNote("");
            setActionOrder(null);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("adminOrders.changeStatus")}</DialogTitle>
            <DialogDescription>{t("adminOrders.changeStatusBody")}</DialogDescription>
          </DialogHeader>
          {actionOrder && next ? (
            <div className="flex items-center gap-2 rounded-xl bg-surface-muted p-3 text-sm">
              <StatusBadge status={actionOrder.status} />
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
                if (!actionOrder || !next) return;
                app.updateOrderStatus(actionOrder.no, next, statusNote.trim() || undefined);
                setStatusNote("");
                setStatusDialog(false);
                setActionOrder(null);
                toast.success(t("common.done"));
              }}
            >
              {t("common.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={cancelDialog}
        onOpenChange={(open) => {
          setCancelDialog(open);
          if (!open) {
            setCancelReason("");
            setActionOrder(null);
          }
        }}
      >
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
                if (!actionOrder) return;
                app.updateOrderStatus(actionOrder.no, "cancelled", cancelReason.trim());
                setCancelDialog(false);
                setCancelReason("");
                setActionOrder(null);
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
