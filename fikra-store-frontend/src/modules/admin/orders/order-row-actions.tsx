import { MoreHorizontal } from "lucide-react";
import { nextStatus, type Order } from "@/shared/lib/mock";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

export function canActOnOrder(order: Order) {
  return order.status !== "cancelled" && order.status !== "completed";
}

export function OrderRowActions({
  order,
  t,
  onAdvance,
  onCancel,
}: {
  order: Order;
  t: (key: string) => string;
  onAdvance: (order: Order) => void;
  onCancel: (order: Order) => void;
}) {
  const next = nextStatus[order.status];
  if (!canActOnOrder(order)) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("common.more")}
        className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
        onClick={(event) => event.stopPropagation()}
      >
        <MoreHorizontal className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {next ? (
          <DropdownMenuItem
            onSelect={() => {
              window.setTimeout(() => onAdvance(order), 0);
            }}
          >
            {next === "confirmed" ? t("status.confirmed") : t("adminOrders.markComplete")}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          className="text-danger"
          onSelect={() => {
            window.setTimeout(() => onCancel(order), 0);
          }}
        >
          {t("common.cancel")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
