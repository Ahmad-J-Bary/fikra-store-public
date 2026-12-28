import { describe, expect, it } from "vitest";
import { purchaseInvoiceModel } from "@/modules/invoice/purchase-invoice-model";
import type { Order, Product } from "@/shared/lib/mock";

const money = (usd: number) => `${usd} $`;
const date = () => "28/12/2026";

const product: Product = {
  id: "lamp",
  slug: "lamp",
  name: { ar: "مصباح الغروب" },
  description: { ar: "" },
  details: { ar: "" },
  category: "home",
  priceUsd: 20,
  discount: null,
  availability: "available",
  status: "active",
  featured: false,
  isNew: false,
  hues: [20],
  images: ["/media/red.webp", "/media/beige.webp"],
  colors: [
    { id: "red", name: "أحمر", hex: "#EF4444", image: "/media/red.webp" },
    { id: "beige", name: "بيج", hex: "#D9C7A7", image: "/media/beige.webp" },
  ],
  createdAt: "2026-12-28T00:00:00.000Z",
  updatedAt: "2026-12-28T00:00:00.000Z",
};

function orderWithColor(colorName: string, colorHex: string): Order {
  return {
    no: "FK-1",
    customerName: "زبون",
    customerPhone: "963900000000",
    city: "دمشق",
    address: "شارع",
    note: "",
    lines: [
      {
        productId: "lamp",
        name: { ar: "مصباح الغروب" },
        unitUsd: 20,
        qty: 1,
        discountPct: 0,
        colorName,
        colorHex,
      },
    ],
    status: "new",
    paymentStatus: "unpaid",
    paymentCurrency: "USD",
    internalNotes: "",
    createdAt: "2026-12-28T00:00:00.000Z",
  };
}

describe("purchase invoice color image", () => {
  it("uses the chosen color image instead of the first product image", () => {
    const model = purchaseInvoiceModel(
      orderWithColor("بيج", "#D9C7A7"),
      [product],
      money,
      date,
      "فكرة",
    );
    expect(model.lines[0]?.image).toContain("/media/beige.webp");
  });

  it("keeps the base product image when the color has no image of its own", () => {
    const noColorImage: Product = {
      ...product,
      colors: [{ id: "beige", name: "بيج", hex: "#D9C7A7" }],
    };
    const model = purchaseInvoiceModel(
      orderWithColor("بيج", "#D9C7A7"),
      [noColorImage],
      money,
      date,
      "فكرة",
    );
    expect(model.lines[0]?.image).toContain("/media/red.webp");
  });
});
