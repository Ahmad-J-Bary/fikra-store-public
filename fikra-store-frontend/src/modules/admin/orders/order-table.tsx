import { type MouseEvent } from "react";
import { toast } from "sonner";
import { formatOrderMoney } from "@/shared/lib/format";
import { nextStatus, orderGrandUsd, type Order } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { orderMobileSurface } from "@/modules/admin/list/mobile-surfaces";
import { selectedRecordClass } from "@/modules/admin/record-workspace";
import { EmptyState, PaymentBadge, StatusBadge } from "@/shared/kit";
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

  const advance = (order: Order) => {
    const next = nextStatus[order.status];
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

  const cancel = (order: Order) => {
    void app
      .updateOrderStatus(order.no, "cancelled")
      .then(() => toast.success(t("common.done")))
      .catch(() => toast.error(t("common.error")));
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
                        {order.lines.reduce(
                          (sum: number, line: { qty: number }) => sum + line.qty,
                          0,
                        )}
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
                          onAdvance={advance}
                          onCancel={cancel}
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
                      "flex w-full min-h-11 cursor-pointer items-center gap-3 rounded-2xl p-3 text-start",
                      orderMobileSurface(order.status),
                      selected && selectedRecordClass,
                    )}
                  >
                    <div className="w-fit max-w-[58%] min-w-0 text-end">
                      <p className="ltr-iso truncate text-sm font-black">{order.no}</p>
                      <p className="truncate text-xs text-muted-foreground">{order.customerName}</p>
                    </div>
                    <div className="ms-auto flex shrink-0 items-center gap-1">
                      <span className="grid justify-items-end gap-1 text-xs">
                        <StatusBadge status={order.status} />
                        <span className="ltr-iso tabular-nums text-sm font-extrabold text-foreground">
                          {formatOrderMoney(
                            orderGrandUsd(order),
                            order.paymentCurrency,
                            order.paymentRate,
                          )}
                        </span>
                      </span>
                      <div className="grid size-8 shrink-0 place-items-center">
                        <OrderRowActions
                          order={order}
                          t={t}
                          onAdvance={advance}
                          onCancel={cancel}
                        />
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
