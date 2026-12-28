//! The WhatsApp text sent to the store owner when an order is created.

use crate::application::records::{OrderDto, OrderLineDto};
use rust_decimal::Decimal;

use super::types::{CreateOrderRequest, to_f64};

fn money_label(usd: f64, currency: &str, rate: f64) -> String {
    if currency == "SYP" && rate.is_finite() && rate > 0.0 {
        format!("{:.2} ل.س", usd * rate)
    } else {
        format!("${usd:.2}")
    }
}

#[allow(clippy::too_many_arguments)]
pub(crate) fn owner_order_message(
    order_no: &str,
    body: &CreateOrderRequest,
    lines: &[OrderLineDto],
    coupon_code: Option<&str>,
    coupon_discount: Decimal,
    total: Decimal,
    invoice_url: &str,
    currency: &str,
    rate: f64,
) -> String {
    let mut items_text = String::new();
    for line in lines {
        let color = if line.color_name.trim().is_empty() {
            String::new()
        } else {
            format!(" ({})", line.color_name.trim())
        };
        items_text.push_str(&format!(
            "- {}{} × {} — {}\n",
            line.name.ar,
            color,
            line.qty,
            money_label(line.unit_usd * f64::from(line.qty), currency, rate)
        ));
    }
    let coupon_line = match coupon_code {
        Some(code) if coupon_discount > Decimal::ZERO => {
            format!(
                "خصم الكوبون ({code}): -{}\n",
                money_label(to_f64(coupon_discount), currency, rate)
            )
        }
        _ => String::new(),
    };
    let currency_label = if currency == "SYP" {
        "ليرة سورية"
    } else {
        "دولار أمريكي"
    };
    let mut text = format!(
        "طلب جديد في المتجر\nرقم الطلب: {order_no}\nالزبون: {}\nالهاتف: {}\nالمدينة: {}\nالعنوان: {}\nالعملة: {currency_label}\n\nالمنتجات:\n{items_text}{coupon_line}الإجمالي: {}",
        body.name.trim(),
        body.phone.trim(),
        body.city.trim(),
        body.address.trim(),
        money_label(to_f64(total), currency, rate),
    );
    let note = body.note.trim();
    if !note.is_empty() {
        text.push_str(&format!("\nملاحظة: {note}"));
    }
    if !invoice_url.is_empty() {
        text.push_str(&format!("\n\nهذا رابط الفاتورة: {invoice_url}"));
    }
    text
}

/// Same owner notice, built from the saved order after the invoice PDF is stored.
pub(crate) fn owner_stored_invoice_message(order: &OrderDto, invoice_url: &str) -> String {
    let body = CreateOrderRequest {
        items: Vec::new(),
        name: order.customer_name.clone(),
        phone: order.customer_phone.clone(),
        city: order.city.clone(),
        address: order.address.clone(),
        note: order.note.clone(),
        discount_code: order.coupon_code.clone(),
        expected_total: None,
        payment_currency: order.payment_currency.clone(),
    };
    let coupon_discount = Decimal::try_from(order.coupon_discount_usd).unwrap_or(Decimal::ZERO);
    let total = Decimal::try_from(order.total_usd).unwrap_or(Decimal::ZERO);
    owner_order_message(
        &order.no,
        &body,
        &order.lines,
        order.coupon_code.as_deref(),
        coupon_discount,
        total,
        invoice_url,
        &order.payment_currency,
        order.payment_rate,
    )
}
