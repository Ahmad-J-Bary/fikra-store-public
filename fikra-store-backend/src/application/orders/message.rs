//! The WhatsApp text sent to the store owner when an order is created.

use crate::infrastructure::db::orders::OrderLineDto;
use rust_decimal::Decimal;

use super::types::{CreateOrderRequest, to_f64};

pub(crate) fn owner_order_message(
    order_no: &str,
    body: &CreateOrderRequest,
    lines: &[OrderLineDto],
    coupon_code: Option<&str>,
    coupon_discount: Decimal,
    total: Decimal,
) -> String {
    let mut items_text = String::new();
    for line in lines {
        items_text.push_str(&format!(
            "• {} × {} — ${:.2}\n",
            line.name.ar, line.qty, line.unit_usd
        ));
    }
    let coupon_line = match coupon_code {
        Some(code) if coupon_discount > Decimal::ZERO => {
            format!("خصم الكوبون ({code}): -${:.2}\n", to_f64(coupon_discount))
        }
        _ => String::new(),
    };
    let mut text = format!(
        "طلب جديد في المتجر\nرقم الطلب: {order_no}\nالزبون: {}\nالهاتف: {}\nالمدينة: {}\nالعنوان: {}\n\nالمنتجات:\n{items_text}{coupon_line}الإجمالي: ${:.2}",
        body.name.trim(),
        body.phone.trim(),
        body.city.trim(),
        body.address.trim(),
        to_f64(total),
    );
    let note = body.note.trim();
    if !note.is_empty() {
        text.push_str(&format!("\nملاحظة: {note}"));
    }
    text
}
