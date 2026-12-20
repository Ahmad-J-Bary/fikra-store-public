/** One saved date choice for the admin orders list. */
export type OrdersPeriod = "all" | "today" | "3days" | "week" | "month" | "custom";

export type OrdersDateFilter = {
  period: OrdersPeriod;
  from: string;
  to: string;
};

export const DEFAULT_ORDERS_DATE: OrdersDateFilter = { period: "all", from: "", to: "" };

export const ORDER_PERIODS: { value: OrdersPeriod; key: string }[] = [
  { value: "all", key: "adminOrders.allPeriods" },
  { value: "today", key: "adminOrders.periodToday" },
  { value: "3days", key: "adminOrders.period3Days" },
  { value: "week", key: "adminOrders.periodWeek" },
  { value: "month", key: "adminOrders.periodMonth" },
  { value: "custom", key: "adminOrders.periodCustom" },
];

const PREF_PREFIX = "fikra-admin-prefs:";
const DATE_KEY = "orders.date";
const OLD_KEYS = ["orders.period", "orders.from", "orders.to"] as const;
const PERIODS: OrdersPeriod[] = ["all", "today", "3days", "week", "month", "custom"];

function isPeriod(value: unknown): value is OrdersPeriod {
  return typeof value === "string" && PERIODS.includes(value as OrdersPeriod);
}

function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(PREF_PREFIX + key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

function asDay(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Local calendar day as YYYY-MM-DD. */
export function isoLocalDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseIsoDay(value: string): Date | undefined {
  const parts = value.split("-");
  if (parts.length !== 3) return undefined;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

/** Inclusive start and end. An empty side means no limit on that side. */
export function resolveOrdersDateRange(filter: OrdersDateFilter): { from: string; to: string } {
  if (filter.period === "custom") {
    const from = filter.from;
    const to = filter.to;
    if (from && to && from > to) return { from: to, to: from };
    return { from, to };
  }
  if (filter.period === "all") return { from: "", to: "" };

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  if (filter.period === "3days") start.setDate(start.getDate() - 2);
  else if (filter.period === "week") start.setDate(start.getDate() - 6);
  else if (filter.period === "month") start.setDate(start.getDate() - 29);
  return { from: isoLocalDay(start), to: isoLocalDay(new Date()) };
}

export function ordersDateIsActive(filter: OrdersDateFilter): boolean {
  const range = resolveOrdersDateRange(filter);
  return Boolean(range.from || range.to);
}

/** Swap the two days when the start is after the end. */
export function orderedCustomRange(from: string, to: string): { from: string; to: string } {
  if (from && to && from > to) return { from: to, to: from };
  return { from, to };
}

/**
 * Move the old period / from / to keys into one `orders.date` value, then
 * delete the old keys so the two date filters cannot apply together again.
 */
export function migrateOrdersDatePref(): void {
  if (typeof window === "undefined") return;
  try {
    if (!window.localStorage.getItem(PREF_PREFIX + DATE_KEY)) {
      const from = asDay(readJson("orders.from"));
      const to = asDay(readJson("orders.to"));
      const oldPeriod = readJson("orders.period");
      let next = DEFAULT_ORDERS_DATE;
      if (from || to) next = { period: "custom", ...orderedCustomRange(from, to) };
      else if (isPeriod(oldPeriod) && oldPeriod !== "custom") {
        next = { period: oldPeriod, from: "", to: "" };
      }
      window.localStorage.setItem(PREF_PREFIX + DATE_KEY, JSON.stringify(next));
    }
    for (const key of OLD_KEYS) window.localStorage.removeItem(PREF_PREFIX + key);
  } catch {
    // Keep going when storage is blocked; the list still works for this visit.
  }
}
