import { describe, expect, it } from "vitest";
import { formatIsoYmd } from "@/shared/lib/format";

describe("formatIsoYmd", () => {
  it("formats ISO timestamps as yyyy/mm/dd", () => {
    expect(formatIsoYmd("2026-03-05T14:22:00.000Z")).toMatch(/^\d{4}\/\d{2}\/\d{2}$/);
  });
});