import { describe, expect, it } from "vitest";
import { atScrollBottom } from "@/modules/storefront/components/chrome/chrome-nav-scroll";

describe("atScrollBottom", () => {
  it("is true at the document end", () => {
    expect(atScrollBottom(900, 800, 1700)).toBe(true);
  });

  it("is false while content remains below the viewport", () => {
    expect(atScrollBottom(400, 800, 2000)).toBe(false);
  });
});