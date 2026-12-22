import { PurchaseInvoice } from "./PurchaseInvoice";
import type { PurchaseInvoiceModel } from "./purchase-invoice-model";

/** Shows the purchase invoice at the width of طلبك, with readable type and no horizontal scroll. */
export function FittedPurchaseInvoice({
  model,
  dense = false,
}: {
  model: PurchaseInvoiceModel;
  dense?: boolean;
}) {
  return (
    <div
      data-invoice-fit
      className={
        dense
          ? "purchase-invoice-dense w-full overflow-hidden bg-white"
          : "w-full overflow-hidden rounded-2xl border bg-white"
      }
    >
      <PurchaseInvoice model={model} compact />
    </div>
  );
}
