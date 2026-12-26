const CODE_PATTERN = /^[A-Z0-9_-]{3,20}$/;

export type MarketerRateField = "code" | "discount" | "commission" | "personal" | "ends";
export type MarketerRateErrorKey =
  "codeInvalid" | "pctInvalid" | "pctRangeInvalid" | "codeEndsRequired";

export function validateMarketerRates(input: {
  code: string;
  discountPct: string;
  commissionPct: string;
  personalPct: string;
  codeLimited?: boolean;
  codeEnds?: string;
}):
  | {
      ok: true;
      values: {
        code: string;
        customerDiscountPct: number;
        commissionPct: number;
        personalDiscountPct: number;
      };
    }
  | { ok: false; errors: Partial<Record<MarketerRateField, MarketerRateErrorKey>> } {
  const errors: Partial<Record<MarketerRateField, MarketerRateErrorKey>> = {};
  const code = input.code.trim().toUpperCase();
  const customerDiscountPct = Number(input.discountPct);
  const commissionPct = Number(input.commissionPct);
  const personalDiscountPct = Number(input.personalPct);

  if (!CODE_PATTERN.test(code)) errors.code = "codeInvalid";
  if (
    !Number.isFinite(customerDiscountPct) ||
    customerDiscountPct <= 0 ||
    customerDiscountPct > 100
  ) {
    errors.discount = "pctInvalid";
  }
  if (!Number.isFinite(commissionPct) || commissionPct < 0 || commissionPct > 100) {
    errors.commission = "pctRangeInvalid";
  }
  if (
    !Number.isFinite(personalDiscountPct) ||
    personalDiscountPct < 0 ||
    personalDiscountPct > 100
  ) {
    errors.personal = "pctRangeInvalid";
  }
  if (input.codeLimited) {
    const ends = (input.codeEnds ?? "").trim();
    if (!ends || Number.isNaN(new Date(ends).getTime())) errors.ends = "codeEndsRequired";
  }

  if (errors.code || errors.discount || errors.commission || errors.personal || errors.ends) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    values: { code, customerDiscountPct, commissionPct, personalDiscountPct },
  };
}
