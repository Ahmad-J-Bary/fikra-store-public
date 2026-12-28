import type { OrderStatus } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";

const STEPS: OrderStatus[] = ["new", "confirmed", "completed"];

export function OrderStatusTimeline({
  status,
  t,
}: {
  status: OrderStatus;
  t: (key: string) => string;
}) {
  if (status === "cancelled") {
    return (
      <p className="rounded-xl border border-danger/30 bg-danger-soft/40 px-3 py-2 text-sm font-bold text-danger">
        {t("status.cancelled")}
      </p>
    );
  }

  const activeIndex = Math.max(0, STEPS.indexOf(status));

  return (
    <ol className="grid gap-2" aria-label={t("account.orderTimeline")}>
      {STEPS.map((step, index) => {
        const done = index <= activeIndex;
        const current = index === activeIndex;
        return (
          <li key={step} className="flex items-center gap-2 text-sm">
            <span
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full text-xs font-black tabular-nums",
                done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                current && "ring-2 ring-primary/30",
              )}
            >
              {index + 1}
            </span>
            <span className={cn("font-bold", !done && "text-muted-foreground")}>
              {t(`status.${step}`)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}