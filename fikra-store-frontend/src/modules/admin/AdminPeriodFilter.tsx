import { CalendarDays, X } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import {
  FilterButton,
  FilterMenuItem,
  FilterPopover,
  FilterPopoverContent,
} from "@/shared/ui/filter-select";
import { Calendar } from "@/shared/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  ORDER_PERIODS,
  isoLocalDay,
  orderedCustomRange,
  parseIsoDay,
  type OrdersDateFilter,
  type OrdersPeriod,
} from "@/modules/admin/orders/orders-date";

const MONTHS_AR = [
  "كانون الثاني",
  "شباط",
  "آذار",
  "نيسان",
  "أيار",
  "حزيران",
  "تموز",
  "آب",
  "أيلول",
  "تشرين الأول",
  "تشرين الثاني",
  "كانون الأول",
];
const WEEKDAYS_AR = ["ح", "ن", "ث", "ر", "خ", "ج", "س"];

function monthLabel(date: Date) {
  return `${MONTHS_AR[date.getMonth()]} ${date.getFullYear()}`;
}

/** Compact day for the phone range row, where the full Arabic date does not fit. */
function compactDay(iso: string) {
  const date = parseIsoDay(iso);
  if (!date) return iso;
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getFullYear()}`;
}

function clearPeriod(onChange: (next: OrdersDateFilter) => void) {
  onChange({ period: "all", from: "", to: "" });
}

function periodButtonLabel(value: OrdersDateFilter, t: (key: string) => string): string {
  if (value.period === "all" || value.period === "custom") return t("adminOrders.period");
  return t(ORDER_PERIODS.find((item) => item.value === value.period)?.key ?? "adminOrders.period");
}

/**
 * Period control opposite the page title. On desktop, custom dates stay in the same place.
 * On a phone, custom dates expand in the toolbar like the search field.
 */
export function AdminPeriodHeader({
  value,
  onChange,
}: {
  value: OrdersDateFilter;
  onChange: (next: OrdersDateFilter) => void;
}) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const shown = periodButtonLabel(value, t);

  if (value.period === "custom") {
    return (
      <div className="hidden lg:block">
        <AdminPeriodRange value={value} onChange={onChange} />
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 lg:w-auto">
      <FilterPopover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <FilterButton
            label={shown}
            active={value.period !== "all"}
            aria-label={t("adminOrders.period")}
            className="w-full max-lg:max-w-none lg:w-auto lg:max-w-36"
          >
            <span className="truncate">{shown}</span>
          </FilterButton>
        </PopoverTrigger>
        <FilterPopoverContent className="w-52">
          <PeriodMenu
            value={value}
            onChoose={(period) => {
              if (period === "custom") {
                onChange({ period: "custom", from: "", to: "" });
                setOpen(false);
                return;
              }
              onChange({ period, from: "", to: "" });
              setOpen(false);
            }}
          />
        </FilterPopoverContent>
      </FilterPopover>
    </div>
  );
}

/** Custom range opposite the title: from, to, and a reset button. */
export function AdminPeriodRange({
  value,
  onChange,
}: {
  value: OrdersDateFilter;
  onChange: (next: OrdersDateFilter) => void;
}) {
  const app = useApp();
  const { t } = app;
  if (value.period !== "custom") return null;

  const setSide = (side: "from" | "to", day: string) => {
    const next =
      side === "from" ? orderedCustomRange(day, value.to) : orderedCustomRange(value.from, day);
    onChange({ period: "custom", ...next });
  };

  return (
    <div className="flex w-full min-w-0 max-w-full items-center gap-2 lg:w-auto">
      <DayDateField
        label={t("adminOrders.from")}
        value={value.from}
        emptyLabel={t("adminOrders.pickDate")}
        formatDate={(iso) => app.date(iso)}
        onChange={(day) => setSide("from", day)}
      />
      <DayDateField
        label={t("adminOrders.to")}
        value={value.to}
        emptyLabel={t("adminOrders.pickDate")}
        formatDate={(iso) => app.date(iso)}
        onChange={(day) => setSide("to", day)}
      />
      <button
        type="button"
        onClick={() => clearPeriod(onChange)}
        aria-label={t("adminOrders.clearDates")}
        title={t("adminOrders.clearDates")}
        className="grid size-11 shrink-0 place-items-center rounded-xl border bg-surface text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}

function PeriodMenu({
  value,
  onChoose,
}: {
  value: OrdersDateFilter;
  onChoose: (period: OrdersPeriod) => void;
}) {
  const { t } = useApp();
  return (
    <div role="menu" aria-label={t("adminOrders.period")}>
      {ORDER_PERIODS.map((item) => (
        <FilterMenuItem
          key={item.value}
          checked={value.period === item.value}
          onSelect={() => onChoose(item.value)}
        >
          {t(item.key)}
        </FilterMenuItem>
      ))}
    </div>
  );
}

export function DayDateField({
  id,
  label,
  value,
  emptyLabel,
  formatDate,
  onChange,
  className,
  invalid,
}: {
  id?: string;
  label: string;
  value: string;
  emptyLabel: string;
  formatDate: (iso: string) => string;
  onChange: (value: string) => void;
  className?: string;
  invalid?: boolean;
}) {
  const date = parseIsoDay(value);
  const shown = date ? formatDate(value) : emptyLabel;
  return (
    <Popover>
      <PopoverTrigger
        id={id}
        aria-label={`${label} ${shown}`}
        aria-invalid={invalid || undefined}
        className={cn(
          "flex h-11 min-w-0 flex-1 items-center gap-1.5 rounded-xl border bg-surface px-2 text-xs font-bold hover:bg-muted lg:w-56 lg:flex-none lg:px-3",
          !date && "text-muted-foreground",
          className,
        )}
      >
        <span className="shrink-0 text-muted-foreground">{label}</span>
        {date ? (
          <CalendarDays
            className="hidden size-4 shrink-0 text-muted-foreground lg:block"
            aria-hidden
          />
        ) : (
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        )}
        <span className="truncate lg:hidden" title={date ? formatDate(value) : undefined}>
          {date ? compactDay(value) : emptyLabel}
        </span>
        <span className="hidden truncate lg:inline">{shown}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(selected) => {
            if (selected) onChange(isoLocalDay(selected));
          }}
          autoFocus
          formatters={{
            formatWeekdayName: (day) => WEEKDAYS_AR[day.getDay()] ?? "",
            formatCaption: monthLabel,
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
