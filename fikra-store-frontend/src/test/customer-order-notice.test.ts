import { describe, expect, it } from "vitest";
import { customerOrderNotice } from "@/shared/lib/customer-order-notice";

describe("customerOrderNotice", () => {
  it("keeps the received message while the order is new", () => {
    expect(customerOrderNotice("new")).toEqual({
      titleKey: "confirm.title",
      bodyKey: "confirm.body",
    });
  });

  it("changes the message after the admin confirms, completes, or cancels", () => {
    expect(customerOrderNotice("confirmed").titleKey).toBe("confirm.confirmedTitle");
    expect(customerOrderNotice("completed").titleKey).toBe("confirm.completedTitle");
    expect(customerOrderNotice("cancelled").titleKey).toBe("confirm.cancelledTitle");
  });
});
