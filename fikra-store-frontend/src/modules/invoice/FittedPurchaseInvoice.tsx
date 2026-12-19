import { PurchaseInvoice } from "./PurchaseInvoice";
import type { PurchaseInvoiceModel } from "./purchase-invoice-model";

/** Shows the purchase invoice at the width of طلبك, with readable type and no horizontal scroll. */
export function FittedPurchaseInvoice({ model }: { model: PurchaseInvoiceModel }) {
  return (
    <div data-invoice-fit className="w-full overflow-hidden rounded-2xl border bg-white">
      <PurchaseInvoice model={model} compact />
    </div>
  );
}
