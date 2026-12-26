import {
  orderDiscountUsd,
  orderGrandUsd,
  orderPersonalDiscount,
  orderTotalUsd,
  type Order,
} from "./mock";
import { invoiceShareUrl } from "./invoice-link";

/** Full order text plus the invoice link, matching the cart WhatsApp handoff. */
export function buildOrderWhatsAppMessage(
  order: Order,
  money: (usd: number) => string,
  invoiceUrl = invoiceShareUrl(order),
): string {
  const lines = order.lines
    .map(
      (line) =>
        `📦 ${line.name.ar}\n   - الكمية: ${line.qty}\n   - السعر: ${money(line.unitUsd * line.qty)}`,
    )
    .join("\n");
  const coupon =
    orderDiscountUsd(order) > 0
      ? orderPersonalDiscount(order)
        ? `\n🎁 خصم المسوق الشخصي (${order.personalDiscountPct ?? 0}%): -${money(order.personalDiscountUsd ?? 0)}`
        : `\n🎁 خصم الكوبون${order.couponCode ? ` (${order.couponCode})` : ""}: -${money(order.couponDiscountUsd ?? 0)}`
      : "\n📌 لا يوجد خصم مفعّل حالياً.";
  const note = order.note.trim() ? `\n📝 ملاحظة: ${order.note.trim()}` : "";

  return [
    `مرحباً ${order.customerName || "عميلنا العزيز"} 👋`,
    "",
    "🛒 تم استلام طلبك. إليك تفاصيل الفاتورة:",
    "",
    `🧾 رقم الطلب: ${order.no}`,
    `👤 الاسم: ${order.customerName || "غير متوفر"}`,
    `📞 رقم الهاتف: ${order.customerPhone || "غير متوفر"}`,
    `🏙️ المدينة: ${order.city || "غير متوفر"}`,
    `📍 العنوان: ${order.address || "غير متوفر"}`,
    `💱 العملة: ${order.paymentCurrency === "SYP" ? "ليرة سورية" : "دولار أمريكي"}`,
    note,
    "",
    "🧾 تفاصيل المنتجات:",
    lines,
    "",
    "💰 ملخص الأسعار:",
    `- إجمالي المنتجات: ${money(orderTotalUsd(order))}`,
    coupon,
    `- الإجمالي النهائي: ${money(orderGrandUsd(order))}`,
    "",
    `📎 يمكنك تحميل الفاتورة من هنا: ${invoiceUrl}`,
  ]
    .filter((line) => line !== "")
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}
