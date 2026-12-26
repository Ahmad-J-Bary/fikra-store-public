import { describe, expect, it } from "vitest";
import { validateMarketerRates } from "@/modules/admin/marketers/marketer-panel-validate";

const valid = {
  code: "fikra954",
  discountPct: "10",
  commissionPct: "5",
  personalPct: "0",
};

describe("validateMarketerRates", () => {
  it("accepts a clean code and percents, including zero commission and personal discount", () => {
    expect(validateMarketerRates(valid)).toEqual({
      ok: true,
      values: {
        code: "FIKRA954",
        customerDiscountPct: 10,
        commissionPct: 5,
        personalDiscountPct: 0,
      },
    });
  });

  it("puts a bad code on the code field", () => {
    expect(validateMarketerRates({ ...valid, code: "ab" })).toEqual({
      ok: false,
      errors: { code: "codeInvalid" },
    });
  });

  it("puts a zero customer discount on the discount field", () => {
    expect(validateMarketerRates({ ...valid, discountPct: "0" })).toEqual({
      ok: false,
      errors: { discount: "pctInvalid" },
    });
  });

  it("puts an out-of-range commission on the commission field", () => {
    expect(validateMarketerRates({ ...valid, commissionPct: "101" })).toEqual({
      ok: false,
      errors: { commission: "pctRangeInvalid" },
    });
  });

  it("puts an out-of-range personal discount on the personal field", () => {
    expect(validateMarketerRates({ ...valid, personalPct: "-1" })).toEqual({
      ok: false,
      errors: { personal: "pctRangeInvalid" },
    });
  });

  it("accepts an unlimited code with no end date", () => {
    expect(validateMarketerRates({ ...valid, codeLimited: false, codeEnds: "" }).ok).toBe(true);
  });

  it("puts a missing end date on the ends field when the code has a limit", () => {
    expect(validateMarketerRates({ ...valid, codeLimited: true, codeEnds: "" })).toEqual({
      ok: false,
      errors: { ends: "codeEndsRequired" },
    });
  });

  it("accepts a limited code with an end date", () => {
    expect(
      validateMarketerRates({ ...valid, codeLimited: true, codeEnds: "2026-12-31T23:59" }).ok,
    ).toBe(true);
  });
});
