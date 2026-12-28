import type { DictKey } from "@/shared/lib/i18n";
import type { OrderStatus } from "@/shared/lib/mock";

/** Banner copy for the customer order page. It follows the live order status. */
export function customerOrderNotice(status: OrderStatus): { titleKey: DictKey; bodyKey: DictKey } {
  switch (status) {
    case "confirmed":
      return { titleKey: "confirm.confirmedTitle", bodyKey: "confirm.confirmedBody" };
    case "completed":
      return { titleKey: "confirm.completedTitle", bodyKey: "confirm.completedBody" };
    case "cancelled":
      return { titleKey: "confirm.cancelledTitle", bodyKey: "confirm.cancelledBody" };
    default:
      return { titleKey: "confirm.title", bodyKey: "confirm.body" };
  }
}
