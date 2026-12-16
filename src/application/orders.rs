//! Order use cases: create an order, move its status, and send its PDF.

use crate::domain::catalog::{Availability, Localized};
use crate::domain::customers::{
    PriceTier, PricingInput, apply_coupon, commission, discount_pct,
};
use crate::domain::digits_only;
use crate::domain::marketers::normalize_code;
use crate::domain::orders::{self as order_rules, OrderStatus};
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::identity::UserRow;
use crate::infrastructure::db::orders::{
    NewOrder, OrderDto, OrderLineDto, ProductPick,
};
use crate::state::AppState;
use base64::Engine as _;
use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Deserialize)]
pub struct CreateOrderItem {
    pub product_id: String,
    pub qty: i32,
}

#[derive(Deserialize)]
pub struct CreateOrderRequest {
    pub items: Vec<CreateOrderItem>,
    pub name: String,
    pub phone: String,
    pub city: String,
    pub address: String,
    #[serde(default)]
    pub note: String,
    #[serde(default)]
    pub discount_code: Option<String>,
    /// Optional total the client shows the customer. The server rejects a mismatch with 409.
    #[serde(default)]
    pub expected_total: Option<f64>,
}

#[derive(Deserialize)]
pub struct StatusRequest {
    pub status: String,
}

#[derive(Deserialize)]
pub struct WhatsAppPdfRequest {
    /// The order PDF as base64, with or without the data URL prefix.
    pub pdf_base64: String,
    #[serde(default)]
    pub file_name: Option<String>,
    /// The message the customer confirms the order with. It becomes the PDF caption.
    #[serde(default)]
    pub message: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WhatsAppPdfResult {
    pub sent: bool,
    /// False when the server has no WhatsApp credentials yet.
    pub configured: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

fn to_f64(value: Decimal) -> f64 {
    use rust_decimal::prelude::ToPrimitive;
    value.to_f64().unwrap_or(0.0)
}

/// The owner number: the environment wins, then the store WhatsApp number from the settings.
pub async fn owner_number(state: &AppState, pool: &db::DbPool) -> Result<Option<String>, AppError> {
    let from_env = crate::domain::settings::normalize_phone(&state.config.whatsapp.owner_number);
    if from_env.len() >= 8 {
        return Ok(Some(from_env));
    }
    let saved = db::settings::saved_whatsapp(pool).await?;
    Ok(saved
        .map(|raw| crate::domain::settings::normalize_phone(&raw))
        .filter(|number| number.len() >= 8))
}

fn visible_for_tier(product: &ProductPick, tier: &str) -> bool {
    match tier {
        "half" => product.visible_to_half,
        "wholesale" => product.visible_to_wholesale,
        _ => product.visible_to_retail,
    }
}

fn category_visible(category: Option<(bool, bool, bool, bool)>, tier: &str) -> bool {
    match category {
        None => true,
        Some((active, retail, half, wholesale)) => {
            active
                && match tier {
                    "half" => half,
                    "wholesale" => wholesale,
                    _ => retail,
                }
        }
    }
}

/// Create an order. The server computes every price and total from the database.
pub async fn create_order(
    state: &AppState,
    user: Option<UserRow>,
    body: CreateOrderRequest,
) -> Result<OrderDto, AppError> {
    if body.items.is_empty() {
        return Err(AppError::validation_error("The cart is empty"));
    }
    if body.name.trim().is_empty() || body.phone.trim().is_empty() {
        return Err(AppError::validation_error("Name and phone are required"));
    }
    if body.address.trim().is_empty() {
        return Err(AppError::validation_error("Delivery address is required"));
    }

    let pool = state.db()?;
    let mut tx = pool.begin().await?;

    // Orders carry a customer session after OTP. Without one, read the type by phone digits.
    let mut customer_id = user.as_ref().map(|u| u.id);
    let tier = match user.as_ref() {
        Some(u) if !u.price_tier.is_empty() => u.price_tier.clone(),
        _ => db::customers::tier_for_phone(pool, &body.phone).await?,
    };
    if tier != "retail"
        && customer_id.is_none()
        && let Some(id) = db::orders::find_customer_by_phone(&mut tx, &digits_only(&body.phone)).await?
    {
        customer_id = Some(id);
    }
    let tier_enum = PriceTier::parse(&tier);

    let mut lines: Vec<OrderLineDto> = Vec::new();
    let mut subtotal = Decimal::ZERO;

    for item in &body.items {
        if item.qty < 1 {
            return Err(AppError::validation_error("Quantity must be at least 1"));
        }
        let product = db::orders::find_product(&mut tx, &item.product_id)
            .await?
            .ok_or_else(|| AppError::unavailable("A product in the cart was not found"))?;

        if !visible_for_tier(&product, tier_enum.as_str()) {
            // The store clears the cart on this code and shows no message.
            return Err(AppError::unavailable(&format!(
                "{} is not available for your account",
                product.name_en
            )));
        }
        // A hidden category hides its products from that customer type too.
        let category = db::orders::find_category_visibility(&mut tx, &product.category_slug).await?;
        if !category_visible(category, tier_enum.as_str()) {
            return Err(AppError::unavailable(&format!(
                "{} is not available for your account",
                product.name_en
            )));
        }
        if Availability::parse(&product.availability).is_some_and(|a| a.is_sold_out()) {
            return Err(AppError::validation_error(&format!(
                "{} is sold out",
                product.name_en
            )));
        }

        let pricing = PricingInput::from_f64(
            product.price_usd,
            product
                .discount_type
                .as_deref()
                .zip(product.discount_value),
            product.half_wholesale_price_usd,
            product.wholesale_price_usd,
            product.half_wholesale_min_qty,
            product.wholesale_min_qty,
        );
        let unit = pricing.unit_price(tier_enum, item.qty);
        let pct = discount_pct(pricing.price, unit);

        subtotal += unit * Decimal::from(item.qty);
        lines.push(OrderLineDto {
            product_id: product.id.to_string(),
            name: Localized {
                ar: product.name_ar,
                en: product.name_en,
            },
            unit_usd: to_f64(unit.round_dp(2)),
            qty: item.qty,
            discount_pct: pct,
        });
    }

    // A discount code is checked here, never trusted from the browser.
    let mut coupon_code: Option<String> = None;
    let mut coupon_discount = Decimal::ZERO;
    let mut marketer_id: Option<Uuid> = None;
    let mut commission_pct = Decimal::ZERO;
    let mut commission_usd = Decimal::ZERO;
    let mut total = subtotal.round_dp(2);

    if let Some(code) = body
        .discount_code
        .as_deref()
        .map(normalize_code)
        .filter(|code| !code.is_empty())
    {
        {
            let found = db::orders::find_marketer_by_code(&mut tx, &code)
                .await?
                .ok_or_else(|| AppError::coupon("Invalid discount code"))?;
            if !found.customer_discount_pct.is_finite() || found.customer_discount_pct <= 0.0 {
                return Err(AppError::coupon("Invalid discount code"));
            }
            if digits_only(&body.phone) == digits_only(&found.phone) {
                return Err(AppError::coupon("You cannot use your own discount code"));
            }
            let pct = Decimal::try_from(found.customer_discount_pct).unwrap_or(Decimal::ZERO);
            let (discount, discounted_total) = apply_coupon(total, pct);
            let pct_commission = Decimal::try_from(found.commission_pct).unwrap_or(Decimal::ZERO);
            coupon_discount = discount;
            total = discounted_total;
            commission_usd = commission(total, pct_commission);
            commission_pct = pct_commission;
            coupon_code = Some(code);
            marketer_id = Some(found.user_id);
        }
    }

    if let Some(expected) = body.expected_total
        && (!expected.is_finite() || (expected - to_f64(total)).abs() > 0.005)
    {
        return Err(AppError::TotalMismatch(
            "Order total changed, refresh your cart".to_string(),
        ));
    }

    // nextval is atomic, so two checkouts never get the same order number.
    let sequence = db::orders::next_order_sequence(&mut tx).await?;
    let order_no = order_rules::order_number(sequence);
    let order_id = Uuid::new_v4();
    let commission_status = if marketer_id.is_some() { "pending" } else { "none" };

    db::orders::insert_order(
        &mut tx,
        order_id,
        &NewOrder {
            order_no: &order_no,
            user_id: customer_id,
            customer_name: body.name.trim(),
            customer_phone: body.phone.trim(),
            city: body.city.trim(),
            address: body.address.trim(),
            note: body.note.trim(),
            total_usd: to_f64(total),
            coupon_code: coupon_code.as_deref(),
            coupon_discount_usd: to_f64(coupon_discount),
            marketer_id,
            commission_pct: to_f64(commission_pct),
            commission_usd: to_f64(commission_usd),
            commission_status,
        },
    )
    .await?;

    for line in &lines {
        db::orders::insert_order_item(&mut tx, order_id, line).await?;
    }

    db::notifications::push(
        &mut tx,
        "order",
        "طلب جديد",
        "New order",
        &format!("{} · {}", body.name.trim(), order_no),
        &format!("{} · {}", body.name.trim(), order_no),
        &format!("/admin/orders/{}", order_no),
    )
    .await?;

    db::notifications::log(
        &mut tx,
        body.name.trim(),
        "order",
        "أنشأ طلباً",
        "Placed an order",
        &order_no,
        &order_no,
    )
    .await?;

    tx.commit().await?;

    // Tell the store owner about the new order over WhatsApp. Sending runs after
    // the order is saved, so a WhatsApp problem never blocks the customer.
    let text = owner_order_message(&order_no, &body, &lines, coupon_code.as_deref(), coupon_discount, total);
    if state.whatsapp.is_configured()
        && let Ok(Some(to)) = owner_number(state, pool).await
    {
        let sender = state.whatsapp.clone();
        let notify_no = order_no.clone();
        tokio::spawn(async move {
            match sender.send_text(&to, &text).await {
                Ok(()) => tracing::info!("WhatsApp order message sent for {notify_no}"),
                Err(err) => tracing::warn!("WhatsApp order message failed for {notify_no}: {err}"),
            }
        });
    }

    db::orders::load_order(pool, &order_no)
        .await?
        .ok_or_else(|| AppError::Internal("Order was saved but could not be loaded".into()))
}

fn owner_order_message(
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

/// Move an order to a new status through the domain state machine.
pub async fn update_order_status(
    state: &AppState,
    admin_email: &str,
    no: &str,
    raw_status: &str,
) -> Result<OrderDto, AppError> {
    let target = OrderStatus::parse(raw_status)
        .ok_or_else(|| AppError::validation_error("Unknown order status"))?;
    let pool = state.db()?;
    let current = db::orders::load_order(pool, no)
        .await?
        .ok_or_else(|| AppError::not_found("Order not found"))?;
    let from = OrderStatus::parse(&current.status)
        .ok_or_else(|| AppError::validation_error("Unknown order status"))?;

    let action = order_rules::action_for(target).ok_or_else(|| {
        AppError::conflict(&format!(
            "لا يمكن نقل الطلب من حالة {} إلى حالة {}",
            from.as_str(),
            target.as_str()
        ))
    })?;
    let new_status = order_rules::next(from, action, order_rules::Role::Admin)?;
    db::orders::set_order_status(pool, no, new_status.as_str()).await?;

    let mut conn = pool.acquire().await?;
    db::notifications::log(
        &mut conn,
        admin_email,
        "order",
        "غيّر حالة الطلب",
        "Changed order status",
        no,
        no,
    )
    .await?;
    drop(conn);

    db::orders::load_order(pool, no)
        .await?
        .ok_or_else(|| AppError::not_found("Order not found"))
}

/// A customer cancels their own order while it is still new.
pub async fn cancel_order(
    state: &AppState,
    user: &UserRow,
    no: &str,
) -> Result<OrderDto, AppError> {
    let pool = state.db()?;
    let orders = db::orders::load_orders(pool, Some(user.id)).await?;
    let order = orders
        .into_iter()
        .find(|o| o.no == no)
        .ok_or_else(|| AppError::not_found("Order not found"))?;
    let from = OrderStatus::parse(&order.status)
        .ok_or_else(|| AppError::validation_error("Unknown order status"))?;
    let new_status = order_rules::next(from, order_rules::OrderAction::Cancel, order_rules::Role::Customer)?;
    db::orders::set_order_status(pool, no, new_status.as_str()).await?;
    let mut conn = pool.acquire().await?;
    db::notifications::log(
        &mut conn,
        &user.email,
        "order",
        "ألغى طلبه",
        "Cancelled the order",
        no,
        no,
    )
    .await?;
    drop(conn);
    db::orders::load_order(pool, no)
        .await?
        .ok_or_else(|| AppError::not_found("Order not found"))
}

/// Send the order PDF to the store owner on WhatsApp.
pub async fn send_order_pdf(
    state: &AppState,
    no: &str,
    body: WhatsAppPdfRequest,
) -> Result<WhatsAppPdfResult, AppError> {
    let pool = state.db()?;
    let (customer_name, customer_phone, total_usd) = db::orders::order_summary(pool, no)
        .await?
        .ok_or_else(|| AppError::not_found("Order not found"))?;

    let encoded = body.pdf_base64.trim();
    // Accept a full data URL as well as the bare base64 text.
    let encoded = encoded
        .split_once(',')
        .map(|(_, data)| data)
        .unwrap_or(encoded);
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(encoded)
        .map_err(|_| AppError::validation_error("The PDF file is not valid"))?;
    if bytes.len() < 5 || &bytes[..4] != b"%PDF" {
        return Err(AppError::validation_error("The uploaded file is not a PDF"));
    }
    if bytes.len() > 12 * 1024 * 1024 {
        return Err(AppError::validation_error("The PDF file is too large"));
    }
    if !state.whatsapp.is_configured() {
        return Ok(WhatsAppPdfResult {
            sent: false,
            configured: false,
            error: None,
        });
    }
    let to = owner_number(state, pool)
        .await?
        .ok_or_else(|| AppError::validation_error("No store WhatsApp number is set"))?;

    let clean_name = body
        .file_name
        .as_deref()
        .map(str::trim)
        .filter(|name| !name.is_empty())
        .map(|name| name.replace(['/', '\\'], "_"))
        .map(|name| {
            if name.to_ascii_lowercase().ends_with(".pdf") {
                name
            } else {
                format!("{name}.pdf")
            }
        })
        .unwrap_or_else(|| format!("order-{no}.pdf"));
    let fallback_caption = format!(
        "فاتورة الطلب {no}\n{customer_name} — {customer_phone}\nالإجمالي: ${total_usd:.2}"
    );
    // The confirmation message travels as the caption of the attached PDF.
    let caption = body
        .message
        .as_deref()
        .map(str::trim)
        .filter(|text| !text.is_empty())
        .map(|text| text.chars().take(1000).collect::<String>())
        .unwrap_or(fallback_caption);

    match state
        .whatsapp
        .send_document(&to, bytes, &clean_name, &caption)
        .await
    {
        Ok(()) => Ok(WhatsAppPdfResult {
            sent: true,
            configured: true,
            error: None,
        }),
        Err(err) => {
            tracing::warn!("WhatsApp order PDF failed for {no}: {err}");
            Ok(WhatsAppPdfResult {
                sent: false,
                configured: true,
                error: Some(err),
            })
        }
    }
}
