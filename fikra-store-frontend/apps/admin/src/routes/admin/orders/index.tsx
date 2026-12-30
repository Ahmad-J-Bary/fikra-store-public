import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { useApp } from "@/shared/lib/app-state";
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
import { AdminPeriodHeader, AdminPeriodRange } from "@/modules/admin/AdminPeriodFilter";
import { EmptyState, PaymentBadge, StatusBadge } from "@/shared/kit";
import { FilterRow, FilterSelect } from "@/shared/ui/filter-select";
import { SelectItem } from "@/shared/ui/select";
import { OrderPanel } from "@/modules/admin/orders/order-panel";
import { OrderTable } from "@/modules/admin/orders/order-table";
import { RecordWorkspace } from "@/modules/admin/record-workspace";
import {
  DEFAULT_ORDERS_DATE,
  migrateOrdersDatePref,
  ordersDateIsActive,
  resolveOrdersDateRange,
  type OrdersDateFilter,
} from "@/modules/admin/orders/orders-date";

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

export const Route = createFileRoute("/admin/orders/")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { status?: OrderStatus; order?: string; invoice?: boolean } => {
    const status = search["status"];
    const order = search["order"];
    const result: { status?: OrderStatus; order?: string; invoice?: boolean } = {};
    if (ORDER_STATUSES.includes(status as OrderStatus)) result.status = status as OrderStatus;
    if (typeof order === "string" && order) result.order = order;
    if (search["invoice"] === true || search["invoice"] === "1" || search["invoice"] === 1) {
      result.invoice = true;
    }
    return result;
  },
  head: () => ({ meta: [{ title: "الطلبات | إدارة المتجر" }] }),
  component: AdminOrders,
});

const tabs: (OrderStatus | "all")[] = ["all", ...ORDER_STATUSES];

function AdminOrders() {
  const app = useApp();
  const { t } = app;
  const { status, order: selectedOrder, invoice } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState("");
  migrateOrdersDatePref();
  const [dateFilter, setDateFilter] = useAdminPref<OrdersDateFilter>(
    "orders.date",
    DEFAULT_ORDERS_DATE,
  );
  // Server render cannot see localStorage, so apply the migrated date after mount.
  useEffect(() => {
    migrateOrdersDatePref();
    try {
      const raw = window.localStorage.getItem("fikra-admin-prefs:orders.date");
      if (!raw) return;
      setDateFilter(JSON.parse(raw) as OrdersDateFilter);
    } catch {
      // Keep the in-memory choice when storage is blocked or the saved text is broken.
    }
  }, [setDateFilter]);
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
    void navigate({
      to: "/admin/orders",
      search: selectedOrder ? { order: selectedOrder, ...(invoice ? { invoice: true } : {}) } : {},
    });
  }, [status, navigate, setStatusFilter, selectedOrder, invoice]);

  const openOrder = (orderNo: string, openInvoice = false) => {
    void navigate({
      to: "/admin/orders",
      search: openInvoice ? { order: orderNo, invoice: true } : { order: orderNo },
    });
  };

  const closeOrder = () => {
    void navigate({ to: "/admin/orders", search: {} });
  };

  const active = statusFilter;
  const range = resolveOrdersDateRange(dateFilter);
  const dateActive = ordersDateIsActive(dateFilter);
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
      if (range.from && created < range.from) return false;
      if (range.to && created > range.to) return false;
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const selected = app.orders.find((item) => item.no === selectedOrder) ?? null;
  const activeFilterCount =
    (active !== "all" ? 1 : 0) +
    (tierFilter !== "all" ? 1 : 0) +
    (couponFilter !== "all" ? 1 : 0) +
    (dateActive ? 1 : 0);
  const clearFilters = () => {
    setStatusFilter("all");
    setTierFilter("all");
    setCouponFilter("all");
    setDateFilter(DEFAULT_ORDERS_DATE);
  };

  return (
    <AdminPage
      title={t("adminOrders.title")}
      navCollapsed={Boolean(selected)}
      search={{ value: q, onChange: setQ, placeholder: t("adminOrders.search") }}
      activeFilterCount={activeFilterCount}
      onClearFilters={clearFilters}
      headerExtra={<AdminPeriodHeader value={dateFilter} onChange={setDateFilter} />}
      toolbar={
        <>
          {dateFilter.period === "custom" ? (
            <div className="w-full min-w-0 lg:hidden">
              <AdminPeriodRange value={dateFilter} onChange={setDateFilter} />
            </div>
          ) : null}
          <FilterRow>
            <FilterSelect
              value={active === "all" ? "" : active}
              onValueChange={(value) => setStatusFilter((value || "all") as OrderStatus | "all")}
              placeholder={t("common.status")}
              label={active === "all" ? t("common.status") : t(`status.${active}`)}
            >
              {tabs.map((tab) => (
                <SelectItem key={tab} value={tab}>
                  {tab === "all" ? t("adminOrders.allStatuses") : t(`status.${tab}`)}
                </SelectItem>
              ))}
            </FilterSelect>
            <FilterSelect
              value={tierFilter === "all" ? "" : tierFilter}
              onValueChange={(value) => setTierFilter((value || "all") as PriceTier | "all")}
              placeholder={t("adminOrders.customerTier")}
              label={
                tierFilter === "all" ? t("adminOrders.customerTier") : tierLabel(t, tierFilter)
              }
            >
              <SelectItem value="all">{t("adminOrders.allTiers")}</SelectItem>
              {PRICE_TIERS.map((value) => (
                <SelectItem key={value} value={value}>
                  {tierLabel(t, value)}
                </SelectItem>
              ))}
            </FilterSelect>
            <FilterSelect
              value={couponFilter === "all" ? "" : couponFilter}
              onValueChange={(value) => setCouponFilter((value || "all") as CouponFilter)}
              placeholder={t("adminOrders.couponFilter")}
              label={
                couponFilter === "all"
                  ? t("adminOrders.couponFilter")
                  : t(
                      COUPON_FILTERS.find((item) => item.value === couponFilter)?.key ??
                        "adminOrders.couponFilter",
                    )
              }
            >
              {COUPON_FILTERS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {t(item.key)}
                </SelectItem>
              ))}
            </FilterSelect>
          </FilterRow>
        </>
      }
    >
      <RecordWorkspace
        open={Boolean(selected)}
        isRtl={app.isRtl}
        panel={
          selected ? <OrderPanel key={selected.no} order={selected} onClose={closeOrder} /> : null
        }
      >
        <OrderTable
          {...{
            active,
            app,
            couponFilter,
            dateActive,
            filtered,
            onOpen: openOrder,
            q,
            selectedNo: selected?.no,
            showStatus,
            t,
            tierFilter,
          }}
        />
      </RecordWorkspace>
    </AdminPage>
  );
}
