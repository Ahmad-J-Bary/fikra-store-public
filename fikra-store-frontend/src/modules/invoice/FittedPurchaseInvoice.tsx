import { cn } from "@/shared/lib/utils";
import { PurchaseInvoice } from "./PurchaseInvoice";
import type { PurchaseInvoiceModel } from "./purchase-invoice-model";

/** Shows the purchase invoice at the width of طلبك, with readable type and no horizontal scroll. */
export function FittedPurchaseInvoice({
  model,
  dense = false,
  frameless = false,
}: {
  model: PurchaseInvoiceModel;
  dense?: boolean;
  /** No outer border/radius — fills the parent (cart accordion). */
  frameless?: boolean;
}) {
  return (
    <div
      data-invoice-fit
      data-frameless={frameless ? "true" : undefined}
      className={cn(
        "w-full overflow-hidden bg-white",
        dense && "purchase-invoice-dense",
        !frameless && !dense && "rounded-2xl border",
      )}
    >
      <PurchaseInvoice model={model} compact />
    </div>
  );
}
