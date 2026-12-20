// @ts-nocheck
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { useApp } from "@/shared/lib/app-state";
import { formatOrderMoney } from "@/shared/lib/format";
import { phoneDigits } from "@/shared/lib/phone";
import { useLive } from "@/shared/lib/use-live";
import {
  ORDER_STATUSES,
  PRICE_TIERS,
  orderGrandUsd,
  type OrderStatus,
  type PriceTier,
} from "@/shared/lib/mock";
import { AdminPage } from "@/modules/admin/AdminPage";
import { AdminDateRange } from "@/modules/admin/AdminDateRange";
import { AdminSearch } from "@/modules/admin/AdminToolbar";
import { EmptyState, InvoiceBadge, PaymentBadge, StatusBadge } from "@/shared/kit";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

export function OrderTable(props: Record<string, any>) {
  const { active, app, couponFilter, filtered, from, q, showStatus, start, t, tierFilter, to } =
    props;
  return (
    <>
      {filtered.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            title={
              q ||
              from ||
              to ||
              start ||
              active !== "all" ||
              tierFilter !== "all" ||
              couponFilter !== "all"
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
                    t("adminOrders.invoice"),
                    t("adminOrders.created"),
                  ].map((label) => (
                    <th key={label} className="px-3 py-2.5 text-start font-bold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order.no} className="border-t transition hover:bg-surface-muted/60">
                    <td className="px-3 py-2.5">
                      <Link
                        to="/admin/orders/$orderNo"
                        params={{ orderNo: order.no }}
                        className="ltr-iso font-black underline-offset-4 hover:underline"
                      >
                        {order.no}
                      </Link>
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
                      {order.lines.reduce((sum, line) => sum + line.qty, 0)}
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
                    <td className="px-3 py-2.5">
                      <InvoiceBadge order={order} />
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {app.date(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-3 grid min-h-0 flex-1 content-start gap-2 overflow-y-auto md:hidden">
            {filtered.map((order) => (
              <li key={order.no}>
                <Link
                  to="/admin/orders/$orderNo"
                  params={{ orderNo: order.no }}
                  className="grid gap-2 rounded-2xl border bg-card p-3"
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
                  </div>
                  <p className="text-xs">
                    {order.customerName} —{" "}
                    <span className="ltr-iso text-muted-foreground">{order.customerPhone}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>
                      {order.lines.reduce((sum, line) => sum + line.qty, 0)}{" "}
                      {t("adminOrders.items")}
                    </span>
                    <span aria-hidden>•</span>
                    <span>{app.date(order.createdAt)}</span>
                    <PaymentBadge status={order.paymentStatus} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
