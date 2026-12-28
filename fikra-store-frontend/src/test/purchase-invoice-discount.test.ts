import { describe, expect, it } from "vitest";
import { purchaseInvoiceModel } from "@/modules/invoice/purchase-invoice-model";
import type { Order } from "@/shared/lib/mock";

function order(partial: Partial<Order>): Order {
  return {
    no: "FK-1",
    customerName: "زبون",
    customerPhone: "963900000000",
    city: "دمشق",
    address: "شارع",
    note: "",
    lines: [
      {
        productId: "p1",
        name: { ar: "منتج" },
        unitUsd: 10,
        qty: 1,
        discountPct: 0,
      },
    ],
    status: "new",
    paymentStatus: "unpaid",
    paymentCurrency: "USD",
    internalNotes: "",
    createdAt: "2026-12-27T00:00:00.000Z",
    ...partial,
  };
}

const money = (usd: number) => `${usd} $`;
const date = () => "27/12/2026";

describe("purchase invoice discount label", () => {
  it("names a marketer personal discount on the invoice", () => {
    const model = purchaseInvoiceModel(
      order({ personalDiscountUsd: 1.5, personalDiscountPct: 10 }),
      [],
      money,
      date,
      "فكرة",
    );
    expect(model.discount).toBe("1.5 $");
    expect(model.discountLabel).toBe("خصم شخصي للمسوق:");
  });

  it("keeps the coupon label when a customer used a marketer code", () => {
    const model = purchaseInvoiceModel(
      order({ couponCode: "SARA", couponDiscountUsd: 2 }),
      [],
      money,
      date,
      "فكرة",
    );
    expect(model.discount).toBe("2 $");
    expect(model.discountLabel).toBe("خصم الكوبون:");
  });
});
