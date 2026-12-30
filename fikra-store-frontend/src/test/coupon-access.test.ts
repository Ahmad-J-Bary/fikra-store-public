import { describe, expect, it } from "vitest";
import { blocksDiscountCoupon } from "@/shared/lib/store-session";

describe("blocksDiscountCoupon", () => {
  it("lets a retail customer use a coupon", () => {
    expect(blocksDiscountCoupon("retail", false)).toBe(false);
  });

  it("blocks marketers and merchant tiers", () => {
    expect(blocksDiscountCoupon("retail", true)).toBe(true);
    expect(blocksDiscountCoupon("half", false)).toBe(true);
    expect(blocksDiscountCoupon("wholesale", false)).toBe(true);
  });
});
