import { describe, expect, it } from "vitest";
import { toOrder } from "@fikra/services/transform";
import type { ApiOrder } from "@fikra/services/types";

function apiOrder(paymentStatus: string): ApiOrder {
  return {
    no: "FK-1",
    customerId: null,
    customerName: "زبون",
    customerPhone: "963900000000",
    city: "دمشق",
    address: "شارع",
    note: "",
    lines: [],
    status: "new",
    paymentStatus,
    paymentCurrency: "USD",
    totalUsd: 10,
    createdAt: "2026-12-27T00:00:00.000Z",
  };
}

describe("payment status", () => {
  it("keeps paid and unpaid", () => {
    expect(toOrder(apiOrder("paid")).paymentStatus).toBe("paid");
    expect(toOrder(apiOrder("unpaid")).paymentStatus).toBe("unpaid");
  });

  it("treats a leftover refunded-outside value as unpaid", () => {
    expect(toOrder(apiOrder("refundedOutside")).paymentStatus).toBe("unpaid");
  });
});
