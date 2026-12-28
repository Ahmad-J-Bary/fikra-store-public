import {
  orderDiscountUsd,
  orderGrandUsd,
  orderPersonalDiscount,
  orderShippingUsd,
  orderTotalUsd,
  type Order,
} from "./mock";
import { invoiceShareUrl } from "./invoice-link";
import { orderTrackUrl } from "./order-track-url";

/** Order text the customer sends to the store on WhatsApp, with the invoice link. */
export function buildOrderWhatsAppMessage(
  order: Order,
  money: (usd: number) => string,
  invoiceUrl = invoiceShareUrl(order),
): string {
  const customerName = order.customerName.trim() || "زبون";
  const lines = order.lines
    .map((line) => {
      const color = line.colorName?.trim() ? ` (${line.colorName.trim()})` : "";
      return `- ${line.name.ar}${color} — الكمية: ${line.qty} — السعر: ${money(line.unitUsd * line.qty)}`;
    })
    .join("\n");
  const discountLabel = orderPersonalDiscount(order)
    ? `خصم المسوق الشخصي (${order.personalDiscountPct ?? 0}%)`
    : `خصم الكوبون${order.couponCode ? ` (${order.couponCode})` : ""}`;
  const discountLine =
    orderDiscountUsd(order) > 0
      ? `- ${discountLabel}: -${money(orderDiscountUsd(order))}`
      : "- لا يوجد خصم.";
  const shippingLine =
    orderShippingUsd(order) > 0 ? `- رسوم التوصيل: ${money(orderShippingUsd(order))}` : "";
  const note = order.note.trim() ? `ملاحظة: ${order.note.trim()}` : "";
  const currencyLabel = order.paymentCurrency === "SYP" ? "ليرة سورية" : "دولار أمريكي";

  const sections = [
    [`مرحباً، أنا ${customerName} (الزبون).`, "", "أرسل لكم تفاصيل طلبي:"],
    [
      `رقم الطلب: ${order.no}`,
      `الاسم: ${customerName}`,
      `رقم الهاتف: ${order.customerPhone.trim() || "غير متوفر"}`,
      `المدينة: ${order.city.trim() || "غير متوفر"}`,
      `العنوان: ${order.address.trim() || "غير متوفر"}`,
      `العملة: ${currencyLabel}`,
      ...(note ? [note] : []),
    ],
    ["المنتجات:", lines],
    [
      "ملخص الأسعار:",
      `- إجمالي المنتجات: ${money(orderTotalUsd(order))}`,
      discountLine,
      ...(shippingLine ? [shippingLine] : []),
      `- الإجمالي النهائي: ${money(orderGrandUsd(order))}`,
    ],
    ["وهذا رابط الفاتورة الخاص بي:", invoiceUrl],
    ["متابعة حالة الطلب:", orderTrackUrl(order.no)],
  ];
  return sections.map((section) => section.join("\n")).join("\n\n");
}
