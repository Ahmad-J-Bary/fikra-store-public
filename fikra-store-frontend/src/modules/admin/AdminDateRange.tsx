import { CalendarDays, X } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { Calendar } from "@/shared/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

/**
 * A "from / to" date range for the page header, next to the page title.
 *
 * Each side is a button that opens a calendar. The chosen day is shown in the
 * store language; an empty side shows a placeholder. A small clear button
 * appears as soon as one side has a date.
 */
function toDate(value: string): Date | undefined {
  const parts = value.split("-");
  if (parts.length !== 3) return undefined;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

function toIsoString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function DateField({
  label,
  value,
  onChange,
  monthLabel,
  weekdayNames,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  monthLabel: (date: Date) => string;
  weekdayNames: string[];
}) {
  const app = useApp();
  const { t } = app;
  const date = toDate(value);

  return (
    <span className="flex items-center gap-1.5">
      <span className="text-xs font-bold text-muted-foreground">{label}</span>
      <Popover>
        <PopoverTrigger
          className={cn(
            "inline-flex h-11 min-w-32 items-center gap-2 rounded-xl border bg-surface px-3 text-xs font-bold hover:bg-muted",
            !date && "text-muted-foreground",
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate">{date ? app.date(value) : t("adminOrders.pickDate")}</span>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            selected={date}
            onSelect={(selected) => {
              if (selected) onChange(toIsoString(selected));
            }}
            autoFocus
            formatters={{
              formatWeekdayName: (day) => weekdayNames[day.getDay()] ?? "",
              formatCaption: monthLabel,
            }}
          />
        </PopoverContent>
      </Popover>
    </span>
  );
}

export function AdminDateRange({
  from,
  to,
  onFromChange,
  onToChange,
  className,
}: {
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  className?: string;
}) {
  const app = useApp();
  const { t, lang } = app;
  const monthNames =
    lang === "ar"
      ? [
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
        ]
      : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const weekdayNames =
    lang === "ar" ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"] : ["S", "M", "T", "W", "T", "F", "S"];
  const monthLabel = (date: Date) => `${monthNames[date.getMonth()]} ${date.getFullYear()}`;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <DateField
        label={t("adminOrders.from")}
        value={from}
        onChange={onFromChange}
        monthLabel={monthLabel}
        weekdayNames={weekdayNames}
      />
      <span className="h-5 w-px bg-border" aria-hidden />
      <DateField
        label={t("adminOrders.to")}
        value={to}
        onChange={onToChange}
        monthLabel={monthLabel}
        weekdayNames={weekdayNames}
      />
      {(from || to) && (
        <button
          type="button"
          onClick={() => {
            onFromChange("");
            onToChange("");
          }}
          aria-label={t("adminOrders.clearDates")}
          title={t("adminOrders.clearDates")}
          className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
