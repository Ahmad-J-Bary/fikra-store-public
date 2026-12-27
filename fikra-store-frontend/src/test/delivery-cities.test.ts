import { describe, expect, it } from "vitest";
import { DELIVERY_CITIES, deliveryCityChoices } from "@/shared/lib/cart-contact";

describe("delivery cities", () => {
  it("keeps a saved city that is not on the list", () => {
    expect(deliveryCityChoices("  دمشق  ")[0]).toBe("دمشق");
    expect(deliveryCityChoices("دمشق")).toHaveLength(DELIVERY_CITIES.length + 1);
  });

  it("does not duplicate a listed city", () => {
    expect(deliveryCityChoices("ادلب")).toEqual(DELIVERY_CITIES);
    expect(deliveryCityChoices("")).toEqual(DELIVERY_CITIES);
  });
});
