import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAdminPref } from "@/lib/admin-prefs";
import { useApp } from "@/lib/app-state";
import { phoneDigits } from "@/lib/phone";
import { useLive } from "@/lib/use-live";
import {
  ORDER_STATUSES,
  PRICE_TIERS,
  orderGrandUsd,
  type OrderStatus,
  type PriceTier,
} from "@/lib/mock";
import { AdminPage } from "@/components/admin/AdminPage";
import { AdminDateRange } from "@/components/admin/AdminDateRange";
import { AdminSearch } from "@/components/admin/AdminToolbar";
import { EmptyState, InvoiceBadge, PaymentBadge, StatusBadge } from "@/components/kit";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Period = "all" | "today" | "3days" | "week" | "month";
type CouponFilter = "all" | "with" | "without";

const COUPON_FILTERS: { value: CouponFilter; key: string }[] = [
  { value: "all", key: "adminOrders.couponAll" },
  { value: "with", key: "adminOrders.couponWith" },
  { value: "without", key: "adminOrders.couponWithout" },
];

function tierLabel(t: (key: string) => string, tier: PriceTier) {
  return tier === "wholesale"
    ? t("customers.tierWholesale")
    : tier === "half"
      ? t("customers.tierHalf")
      : t("customers.tierRetail");
}

const PERIODS: { value: Period; key: string }[] = [
  { value: "all", key: "adminOrders.allPeriods" },
  { value: "today", key: "adminOrders.periodToday" },
  { value: "3days", key: "adminOrders.period3Days" },
  { value: "week", key: "adminOrders.periodWeek" },
  { value: "month", key: "adminOrders.periodMonth" },
];

/** First day of the period, as YYYY-MM-DD. An empty text means no limit. */
function periodStart(period: Period): string {
  if (period === "all") return "";
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  if (period === "3days") date.setDate(date.getDate() - 2);
  else if (period === "week") date.setDate(date.getDate() - 6);
  else if (period === "month") date.setDate(date.getDate() - 29);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export const Route = createFileRoute("/admin/orders/")({
  validateSearch: (search: Record<string, unknown>): { status?: OrderStatus } => {
    const status = search["status"];
    return ORDER_STATUSES.includes(status as OrderStatus) ? { status: status as OrderStatus } : {};
  },
  head: () => ({ meta: [{ title: "الطلبات | إدارة المتجر" }] }),
  component: AdminOrders,
});

const tabs: (OrderStatus | "all")[] = ["all", ...ORDER_STATUSES];

function AdminOrders() {
  const app = useApp();
  const { t } = app;
  const { status } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState("");
  const [from, setFrom] = useAdminPref<string>("orders.from", "");
  const [to, setTo] = useAdminPref<string>("orders.to", "");
  const [period, setPeriod] = useAdminPref<Period>("orders.period", "all");
  const [statusFilter, setStatusFilter] = useAdminPref<OrderStatus | "all">(
    "orders.status",
    status ?? "all",
  );
  const [tierFilter, setTierFilter] = useAdminPref<PriceTier | "all">("orders.tier", "all");
  const [couponFilter, setCouponFilter] = useAdminPref<CouponFilter>("orders.coupon", "all");
  // A new order or a status change shows up here without reloading the page.
  useLive(() => app.reloadAdminOrders(), 10_000, { enabled: app.role === "admin" });

  // A link from the dashboard can ask for one status; keep it and clear the URL.
  useEffect(() => {
    if (!status) return;
    setStatusFilter(status);
    void navigate({ to: "/admin/orders", search: {} });
  }, [status, navigate, setStatusFilter]);

  const active = statusFilter;
  const start = periodStart(period);
  // Every row has the same status when a single status is chosen, so hide the column.
  const showStatus = active === "all";
  const filtered = app.orders
    .filter((order) => (active === "all" ? true : order.status === active))
    .filter((order) =>
      tierFilter === "all"
        ? true
        : (app.priceTiers[phoneDigits(order.customerPhone)] ?? "retail") === tierFilter,
    )
    .filter((order) => {
      if (couponFilter === "with") return Boolean(order.couponCode);
      if (couponFilter === "without") return !order.couponCode;
      return true;
    })
    .filter((order) => {
      if (!q.trim()) return true;
      const needle = q.trim().toLowerCase();
      return (
        order.no.toLowerCase().includes(needle) ||
        order.customerName.toLowerCase().includes(needle) ||
        order.customerPhone.includes(needle)
      );
    })
    .filter((order) => {
      const created = order.createdAt.slice(0, 10);
      if (from && created < from) return false;
      if (to && created > to) return false;
      if (start && created < start) return false;
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <AdminPage
      title={t("adminOrders.title")}
      actions={<AdminDateRange from={from} to={to} onFromChange={setFrom} onToChange={setTo} />}
      toolbar={
        <>
          <AdminSearch value={q} onChange={setQ} placeholder={t("adminOrders.search")} />
          <div className="grid w-full grid-cols-2 gap-2 sm:contents">
            <Select
              value={active === "all" ? "" : active}
              onValueChange={(value) => setStatusFilter(value as OrderStatus | "all")}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface px-2 sm:w-36 sm:px-3 lg:w-40"
                aria-label={t("common.status")}
              >
                <SelectValue placeholder={t("common.status")} />
              </SelectTrigger>
              <SelectContent>
                {tabs.map((tab) => (
                  <SelectItem key={tab} value={tab}>
                    {tab === "all" ? t("adminOrders.allStatuses") : t(`status.${tab}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={tierFilter === "all" ? "" : tierFilter}
              onValueChange={(value) => setTierFilter((value || "all") as PriceTier | "all")}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface px-2 sm:w-40 sm:px-3 lg:w-44"
                aria-label={t("adminOrders.customerTier")}
              >
                <SelectValue placeholder={t("adminOrders.customerTier")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("adminOrders.allTiers")}</SelectItem>
                {PRICE_TIERS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {tierLabel(t, value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={couponFilter === "all" ? "" : couponFilter}
              onValueChange={(value) => setCouponFilter((value || "all") as CouponFilter)}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface px-2 sm:w-40 sm:px-3 lg:w-44"
                aria-label={t("adminOrders.couponFilter")}
              >
                <SelectValue placeholder={t("adminOrders.couponFilter")} />
              </SelectTrigger>
              <SelectContent>
                {COUPON_FILTERS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {t(item.key)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={period === "all" ? "" : period}
              onValueChange={(value) => setPeriod(value as Period)}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface px-2 sm:w-36 sm:px-3 lg:w-40"
                aria-label={t("adminOrders.period")}
              >
                <SelectValue placeholder={t("adminOrders.period")} />
              </SelectTrigger>
              <SelectContent>
                {PERIODS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {t(item.key)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      }
    >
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
            <table className="admin-table sticky-head w-full min-w-[900px] text-sm">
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
                      {app.money(orderGrandUsd(order))}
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
                      {app.money(orderGrandUsd(order))}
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
    </AdminPage>
  );
}
