import { describe, expect, it } from "vitest";
import { emptyForm, validateProductForm } from "@/modules/admin/product-editor-utils";
import {
  emptyForm as emptyPanelForm,
  validatePanelForm,
} from "@/modules/admin/product-panel-utils";

const t = (key: string) => key;

describe("product discount validation", () => {
  it("accepts a percent discount that is numerically larger than the base price", () => {
    const form = {
      ...emptyForm(),
      name: "مصباح",
      category: "lamps",
      price: "15.12",
      discountOn: true,
      discountType: "percent" as const,
      discountValue: "20",
    };
    expect(validateProductForm(form, t).discountValue).toBeUndefined();
  });

  it("rejects a percent discount of 100 or more", () => {
    const form = {
      ...emptyForm(),
      name: "مصباح",
      category: "lamps",
      price: "15.12",
      discountOn: true,
      discountType: "percent" as const,
      discountValue: "100",
    };
    expect(validateProductForm(form, t).discountValue).toBe("editor.discountError");
  });

  it("still rejects an amount discount that is not below the base price", () => {
    const form = {
      ...emptyForm(),
      name: "مصباح",
      category: "lamps",
      price: "15.12",
      discountOn: true,
      discountType: "amount" as const,
      discountValue: "15.12",
    };
    expect(validateProductForm(form, t).discountValue).toBe("editor.discountError");
  });

  it("accepts a panel percent discount above the retail price", () => {
    const form = {
      ...emptyPanelForm(),
      name: "مصباح",
      category: "lamps",
      price: "15.12",
      discountOn: true,
      discountType: "percent" as const,
      discountValue: "20",
    };
    expect(validatePanelForm(form, t).discountValue).toBeUndefined();
  });
});
