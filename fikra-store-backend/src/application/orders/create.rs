//! Create an order from the cart. Prices are computed on the server.

use crate::application::records::{NewOrder, OrderDto, OrderLineDto, UserRow};
use crate::domain::catalog::{Availability, Localized};
use crate::domain::customers::{
    PriceTier, PricingInput, apply_coupon, commission, coupon_allowed, discount_pct,
};
use crate::domain::digits_only;
use crate::domain::marketers::{code_window_open, normalize_code, personal_discount_pct};
use crate::domain::orders as order_rules;
use crate::errors::AppError;
use crate::state::AppState;
use rust_decimal::Decimal;
use uuid::Uuid;

use super::types::{CreateOrderRequest, to_f64};
use super::visibility::{category_visible, visible_for_tier};

/// Create an order. The server computes every price and total from the database.
pub async fn create_order(
    state: &AppState,
    user: Option<UserRow>,
    body: CreateOrderRequest,
    idempotency_key: Option<&str>,
) -> Result<OrderDto, AppError> {
    if body.items.is_empty() {
        return Err(AppError::validation_field(
            "items",
            "The cart is empty",
            "السلة فارغة",
        ));
    }
    if body.name.trim().is_empty() || body.phone.trim().is_empty() {
        return Err(AppError::validation_field(
            "phone",
            "Name and phone are required",
            "الاسم ورقم الهاتف مطلوبان",
        ));
    }
    if body.address.trim().is_empty() {
        return Err(AppError::validation_field(
            "address",
            "Delivery address is required",
            "عنوان التوصيل مطلوب",
        ));
    }
    let payment_currency = body.payment_currency.trim().to_ascii_uppercase();
    if payment_currency != "USD" && payment_currency != "SYP" {
        return Err(AppError::validation_field(
            "payment_currency",
            "Payment currency must be USD or SYP",
            "عملة الدفع يجب أن تكون USD أو SYP",
        ));
    }
    let Some(user) = user else {
        return Err(AppError::Unauthorized("Not signed in".into()));
    };
    if digits_only(&body.phone) != digits_only(&user.phone) {
        return Err(AppError::validation_field(
            "phone",
            "Order phone must match the signed-in phone",
            "رقم هاتف الطلب يجب أن يطابق رقم الحساب",
        ));
    }
    let normalized_key = idempotency_key
        .map(str::trim)
        .filter(|value| !value.is_empty());
    if let Some(key) = normalized_key {
        if key.len() > 128 {
            return Err(AppError::validation_field(
                "idempotency_key",
                "Idempotency-Key must be at most 128 characters",
                "مفتاح منع التكرار طويل جداً",
            ));
        }
        if let Some(existing) = state.store.load_order_by_idempotency(user.id, key).await? {
            return Ok(existing);
        }
    }

    let payment_rate = if payment_currency == "SYP" {
        state
            .store
            .read_rate()
            .await?
            .usd_to_syp
            .filter(|rate| rate.is_finite() && *rate > 0.0)
            .ok_or_else(|| AppError::validation_error("The SYP sell rate is not set"))?
    } else {
        1.0
    };
    let mut tx = state.store.begin_order().await?;

    let customer_id = Some(user.id);
    let tier = if user.price_tier.is_empty() {
        "retail".to_string()
    } else {
        user.price_tier.clone()
    };
    let tier_enum = PriceTier::parse(&tier);

    let mut lines: Vec<OrderLineDto> = Vec::new();
    let mut subtotal = Decimal::ZERO;

    for item in &body.items {
        if item.qty < 1 {
            return Err(AppError::validation_error("Quantity must be at least 1"));
        }
        if item.qty > 99 {
            return Err(AppError::validation_error("Quantity must be at most 99"));
        }
        let product = tx
            .find_product(&item.product_id)
            .await?
            .ok_or_else(|| AppError::unavailable("A product in the cart was not found"))?;

        if !visible_for_tier(&product, tier_enum.as_str()) {
            return Err(AppError::unavailable(&format!(
                "{} is not available for your account",
                product.name_en
            )));
        }
        let category = tx.find_category_visibility(&product.category_slug).await?;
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
        if product.stock > 0 && item.qty > product.stock {
            return Err(AppError::validation_error(&format!(
                "{} does not have enough stock",
                product.name_en
            )));
        }

        let pricing = PricingInput::from_f64(
            product.price_usd,
            product.discount_type.as_deref().zip(product.discount_value),
            product.half_wholesale_price_usd,
            product.wholesale_price_usd,
        );
        let Some(unit) = pricing.unit_price(tier_enum) else {
            return Err(AppError::unavailable(&format!(
                "{} is not available for your account",
                product.name_en
            )));
        };
        let pct = discount_pct(pricing.price, unit);
        let (color_name, color_hex) = match item.color_id.as_deref() {
            Some(id) => color_for(&product.colors, id),
            None => (String::new(), String::new()),
        };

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
            color_name,
            color_hex,
        });
    }

    let mut coupon_code: Option<String> = None;
    let mut coupon_discount = Decimal::ZERO;
    let mut personal_pct = 0.0;
    let mut personal_discount = Decimal::ZERO;
    let mut marketer_id: Option<Uuid> = None;
    let mut commission_pct = Decimal::ZERO;
    let mut commission_usd = Decimal::ZERO;
    let mut total = subtotal.round_dp(2);
    let typed_code = body
        .discount_code
        .as_deref()
        .map(normalize_code)
        .filter(|code| !code.is_empty());

    if typed_code.is_some() && !coupon_allowed(&user.role, &tier) {
        return Err(AppError::coupon(if user.role == "marketer" {
            "Marketers cannot use a discount code"
        } else {
            "Wholesale accounts cannot use a discount code"
        }));
    }

    if user.role == "marketer" {
        let shop = state
            .store
            .load_marketer_shop(user.id)
            .await?
            .ok_or_else(|| AppError::Forbidden("Active marketer account required".into()))?;
        if shop.status != "active" {
            return Err(AppError::Forbidden(
                "Active marketer account required".into(),
            ));
        }
        personal_pct =
            personal_discount_pct(shop.personal_discount_enabled, shop.personal_discount_pct);
        if personal_pct > 0.0 {
            let pct = Decimal::try_from(personal_pct).unwrap_or(Decimal::ZERO);
            let (discount, discounted_total) = apply_coupon(total, pct);
            personal_discount = discount;
            total = discounted_total;
        }
    } else if user.role != "customer" {
        return Err(AppError::Forbidden("Customer session required".into()));
    } else if let Some(code) = typed_code {
        let found = tx
            .find_marketer_by_code(&code)
            .await?
            .ok_or_else(|| AppError::coupon("Invalid discount code"))?;
        if !found.customer_discount_pct.is_finite() || found.customer_discount_pct <= 0.0 {
            return Err(AppError::coupon("Invalid discount code"));
        }
        if !code_window_open(
            found.status == "active",
            found.code_active,
            found.code_starts_at,
            found.code_ends_at,
            state.clock.now(),
        ) {
            return Err(coupon_window_error(
                found.status == "active",
                found.code_active,
                found.code_starts_at,
                found.code_ends_at,
                state.clock.now(),
            ));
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

    // Delivery fee comes from the admin city list. Unknown cities keep zero for old addresses.
    let shipping = state
        .store
        .delivery_city_shipping(body.city.trim())
        .await?
        .filter(|value| value.is_finite() && *value > 0.0)
        .unwrap_or(0.0);
    let shipping_dec = Decimal::try_from(shipping)
        .unwrap_or(Decimal::ZERO)
        .round_dp(2);
    total += shipping_dec;

    if let Some(expected) = body.expected_total
        && (!expected.is_finite() || (expected - to_f64(total)).abs() > 0.005)
    {
        return Err(AppError::TotalMismatch(
            "Order total changed, refresh your cart".to_string(),
        ));
    }

    let sequence = tx.next_order_sequence().await?;
    let order_no = order_rules::order_number(sequence);
    let order_id = Uuid::new_v4();
    let invoice_pdf_token = format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple());
    let commission_status = if marketer_id.is_some() {
        "pending"
    } else {
        "none"
    };

    let insert_result = tx
        .insert_order(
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
                shipping_usd: to_f64(shipping_dec),
                coupon_code: coupon_code.as_deref(),
                coupon_discount_usd: to_f64(coupon_discount),
                personal_discount_pct: personal_pct,
                personal_discount_usd: to_f64(personal_discount),
                marketer_id,
                commission_pct: to_f64(commission_pct),
                commission_usd: to_f64(commission_usd),
                commission_status,
                invoice_pdf_token: &invoice_pdf_token,
                payment_currency: &payment_currency,
                payment_rate,
                idempotency_key: normalized_key,
            },
        )
        .await;
    if let Err(err) = insert_result {
        if matches!(&err, AppError::Conflict(msg) if msg == "Duplicate idempotency key")
            && let Some(key) = normalized_key
            && let Some(existing) = state.store.load_order_by_idempotency(user.id, key).await?
        {
            return Ok(existing);
        }
        return Err(err);
    }

    for line in &lines {
        tx.insert_order_item(order_id, line).await?;
    }

    tx.push_notification(
        "order",
        "طلب جديد",
        "طلب جديد",
        &format!("{} · {}", body.name.trim(), order_no),
        &format!("{} · {}", body.name.trim(), order_no),
        &format!("/admin/orders/{}", order_no),
    )
    .await?;

    tx.commit().await?;

    state
        .store
        .load_order(&order_no)
        .await?
        .ok_or_else(|| AppError::Internal("Order was saved but could not be loaded".into()))
}

#[derive(serde::Deserialize)]
struct ProductColorPick {
    id: String,
    name: String,
    #[serde(default)]
    hex: Option<String>,
}

/// Resolve the chosen color from the product's own color list, never from the client.
fn color_for(colors_json: &str, color_id: &str) -> (String, String) {
    let colors: Vec<ProductColorPick> = serde_json::from_str(colors_json).unwrap_or_default();
    let Some(color) = colors.into_iter().find(|color| color.id == color_id) else {
        return (String::new(), String::new());
    };
    let hex = color.hex.unwrap_or_default().trim().to_string();
    let valid_hex =
        hex.len() == 7 && hex.starts_with('#') && hex[1..].chars().all(|ch| ch.is_ascii_hexdigit());
    (
        color.name.trim().to_string(),
        if valid_hex { hex } else { String::new() },
    )
}

fn coupon_window_error(
    marketer_active: bool,
    code_active: bool,
    starts_at: Option<chrono::DateTime<chrono::Utc>>,
    ends_at: Option<chrono::DateTime<chrono::Utc>>,
    now: chrono::DateTime<chrono::Utc>,
) -> AppError {
    if !marketer_active || !code_active {
        AppError::coupon("Discount code is inactive")
    } else if starts_at.is_some_and(|start| now < start) {
        AppError::coupon("Discount code is not active yet")
    } else if ends_at.is_some_and(|end| now > end) {
        AppError::coupon("Discount code has expired")
    } else {
        AppError::coupon("Invalid discount code")
    }
}
