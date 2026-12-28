import { describe, expect, it } from "vitest";
import { customerFromApiUser, hasStoreAccount } from "@/shared/lib/store-session";

describe("store-session", () => {
  it("maps API user to storefront customer", () => {
    expect(
      customerFromApiUser({
        id: "1",
        email: "a@b.co",
        fullName: "أحمد",
        phone: "+963900000000",
        role: "marketer",
        isActive: true,
      }),
    ).toEqual({ name: "أحمد", phone: "+963900000000", email: "a@b.co" });
  });

  it("treats marketer session as account when customer is set", () => {
    const customer = { name: "أحمد", phone: "1", email: "a@b.co" };
    expect(hasStoreAccount({ role: "customer", customer })).toBe(true);
    expect(hasStoreAccount({ role: "guest", customer: null })).toBe(false);
  });
});