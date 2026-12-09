import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Search } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/lib/app-state";
import { ORDER_STATUSES, orderTotalUsd, type OrderStatus } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { AdminShell } from "@/components/admin/AdminShell";
import { EmptyState, InvoiceBadge, PaymentBadge, StatusBadge } from "@/components/kit";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SortKey = "newest" | "oldest" | "total";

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
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");

  const active = status ?? "all";
  const filtered = app.orders
    .filter((order) => (active === "all" ? true : order.status === active))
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
      return true;
    })
    .sort((a, b) => {
      if (sort === "total") return orderTotalUsd(b) - orderTotalUsd(a);
      if (sort === "oldest") return a.createdAt.localeCompare(b.createdAt);
      return b.createdAt.localeCompare(a.createdAt);
    });

  return (
    <AdminShell
      title={t("adminOrders.title")}
      description={t("adminOrders.body")}
      breadcrumb={
        <nav
          aria-label={t("admin.area")}
          className="flex items-center gap-1 text-xs text-muted-foreground"
        >
          <Link to="/admin" className="hover:text-foreground">
            {t("admin.navHome")}
          </Link>
          <ChevronLeft className="size-3" aria-hidden />
          <span className="font-bold text-foreground">{t("adminOrders.title")}</span>
        </nav>
      }
      wide
    >
      <div className="flex gap-1 overflow-x-auto no-scrollbar rounded-2xl border bg-card p-1.5">
        {tabs.map((tab) => {
          const count =
            tab === "all"
              ? app.orders.length
              : app.orders.filter((order) => order.status === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => void navigate({ search: tab === "all" ? {} : { status: tab } })}
              aria-pressed={active === tab}
              className={cn(
                "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition",
                active === tab
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              {tab === "all" ? t("common.all") : t(`status.${tab}`)}
              <span className="ltr-iso rounded-full bg-black/10 px-1.5 text-[10px]">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid gap-2 md:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <label className="relative">
          <span className="sr-only">{t("adminOrders.search")}</span>
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder={t("adminOrders.search")}
            className="h-11 ps-9"
          />
        </label>
        <label className="flex items-center gap-2 rounded-xl border bg-surface px-2 text-xs font-bold">
          <span className="text-muted-foreground">{t("adminOrders.dateRange")}</span>
          <input
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            aria-label={t("shop.min")}
            className="ltr-iso h-9 bg-transparent text-xs outline-none"
          />
          <span aria-hidden>—</span>
          <input
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            aria-label={t("shop.max")}
            className="ltr-iso h-9 bg-transparent text-xs outline-none"
          />
        </label>
        <Select value={sort} onValueChange={(value) => setSort(value as SortKey)}>
          <SelectTrigger className="h-11 w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">{t("shop.sortNewest")}</SelectItem>
            <SelectItem value="oldest">{t("shop.sortNewest")} ↑</SelectItem>
            <SelectItem value="total">{t("common.total")}</SelectItem>
          </SelectContent>
        </Select>
        <span className="inline-flex min-h-11 items-center justify-center rounded-xl bg-surface-muted px-3 text-xs font-bold text-muted-foreground">
          {filtered.length} {t("common.results")}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title={
              q || from || to || status
                ? t("adminOrders.filteredEmpty")
                : t("adminOrders.emptyTitle")
            }
            body={t("adminOrders.emptyBody")}
          />
        </div>
      ) : (
        <>
          <div className="mt-4 hidden overflow-x-auto rounded-2xl border bg-card md:block">
            <table className="admin-table w-full min-w-[900px] text-sm">
              <thead className="bg-surface-muted text-xs text-muted-foreground">
                <tr>
                  {[
                    t("adminOrders.orderNo"),
                    t("adminOrders.customer"),
                    t("adminOrders.items"),
                    t("adminOrders.total"),
                    t("adminOrders.status"),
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
                    </td>
                    <td className="ltr-iso px-3 py-2.5">
                      {order.lines.reduce((sum, line) => sum + line.qty, 0)}
                    </td>
                    <td className="ltr-iso px-3 py-2.5 font-bold">
                      {app.money(orderTotalUsd(order))}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={order.status} />
                    </td>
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

          <ul className="mt-4 grid gap-2 md:hidden">
            {filtered.map((order) => (
              <li key={order.no}>
                <Link
                  to="/admin/orders/$orderNo"
                  params={{ orderNo: order.no }}
                  className="grid gap-2 rounded-2xl border bg-card p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="ltr-iso text-sm font-black">{order.no}</span>
                    <StatusBadge status={order.status} />
                    <span className="ltr-iso ms-auto text-sm font-extrabold">
                      {app.money(orderTotalUsd(order))}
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
    </AdminShell>
  );
}
