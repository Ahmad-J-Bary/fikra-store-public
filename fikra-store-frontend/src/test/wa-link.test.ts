import { describe, expect, it } from "vitest";
import { waLink } from "@/shared/lib/format";

describe("waLink", () => {
  it("opens a chat with no prepared message when the text is empty", () => {
    expect(waLink("", "963900000000")).toBe("https://wa.me/963900000000");
  });

  it("keeps a prepared message when one is given", () => {
    expect(waLink("مرحباً", "963900000000")).toBe(
      `https://wa.me/963900000000?text=${encodeURIComponent("مرحباً")}`,
    );
  });
});
