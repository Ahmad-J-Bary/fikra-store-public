import type { CartDetail } from "@/app/contexts/model";
import type { CartContact } from "./cart-contact";
import type { Order } from "./mock";

/** Invoice preview for the cart, before the order is saved. */
export function draftOrderFromCart(
  details: CartDetail[],
  contact: CartContact,
  coupon: { code: string; pct: number } | null,
  couponDiscountUsd: number,
  currency: Order["paymentCurrency"] = "USD",
  rate = 1,
  shippingUsd = 0,
): Order {
  return {
    no: String(Date.now()),
    customerName: contact.name.trim(),
    customerPhone: contact.phone.trim(),
    city: contact.city.trim(),
    address: contact.address.trim(),
    note: "",
    lines: details.map(({ product, color, qty, lineUsd }) => ({
      productId: product.id,
      name: product.name,
      unitUsd: qty > 0 ? lineUsd / qty : lineUsd,
      qty,
      discountPct: 0,
      ...(color?.name ? { colorName: color.name } : {}),
      ...(color?.hex ? { colorHex: color.hex } : {}),
    })),
    shippingUsd,
    status: "new",
    paymentStatus: "unpaid",
    paymentCurrency: currency,
    paymentRate: currency === "SYP" ? rate : 1,
    internalNotes: "",
    createdAt: new Date().toISOString(),
    ...(coupon?.code ? { couponCode: coupon.code } : {}),
    couponDiscountUsd,
  };
}
