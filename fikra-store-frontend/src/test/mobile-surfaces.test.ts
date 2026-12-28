import { describe, expect, it } from "vitest";
import {
  applicationMobileSurface,
  customerTierMobileSurface,
  marketerMobileSurface,
  orderMobileSurface,
} from "@/modules/admin/list/mobile-surfaces";

describe("admin mobile list surfaces", () => {
  it("returns a border wash for every order status", () => {
    for (const status of ["new", "confirmed", "completed", "cancelled"] as const) {
      expect(orderMobileSurface(status)).toMatch(/border-s-4/);
    }
  });

  it("returns a border wash for every customer tier", () => {
    for (const tier of ["retail", "half", "wholesale"] as const) {
      expect(customerTierMobileSurface(tier)).toMatch(/border-s-4/);
    }
  });

  it("returns a border wash for merchant and marketer statuses", () => {
    for (const status of ["pending", "approved", "rejected"] as const) {
      expect(applicationMobileSurface(status)).toMatch(/border-s-4/);
    }
    for (const status of ["pending", "active", "suspended", "rejected"] as const) {
      expect(marketerMobileSurface(status)).toMatch(/border-s-4/);
    }
  });
});
