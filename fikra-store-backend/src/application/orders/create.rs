//! Create an order from the cart. Prices are computed on the server.

use crate::domain::catalog::{Availability, Localized};
use crate::domain::customers::{PriceTier, PricingInput, apply_coupon, commission, discount_pct};
use crate::domain::digits_only;
use crate::domain::marketers::normalize_code;
use crate::domain::orders as order_rules;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::identity::UserRow;
use crate::infrastructure::db::orders::{NewOrder, OrderDto, OrderLineDto};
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
    let payment_currency = body.payment_currency.trim().to_ascii_uppercase();
    if payment_currency != "USD" && payment_currency != "SYP" {
        return Err(AppError::validation_error(
            "Payment currency must be USD or SYP",
        ));
    }
    let Some(user) = user else {
        return Err(AppError::Unauthorized("Not signed in".into()));
    };
    if digits_only(&body.phone) != digits_only(&user.phone) {
        return Err(AppError::validation_error(
            "Order phone must match the signed-in phone",
        ));
    }

    let pool = state.db()?;
    let payment_rate = if payment_currency == "SYP" {
        db::rate::read_rate(pool)
            .await?
            .usd_to_syp
            .filter(|rate| rate.is_finite() && *rate > 0.0)
            .ok_or_else(|| AppError::validation_error("The SYP sell rate is not set"))?
    } else {
        1.0
    };
    let mut tx = pool.begin().await?;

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
        let category =
            db::orders::find_category_visibility(&mut tx, &product.category_slug).await?;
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
    let invoice_pdf_token = format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple());
    let commission_status = if marketer_id.is_some() {
        "pending"
    } else {
        "none"
    };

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
            invoice_pdf_token: &invoice_pdf_token,
            payment_currency: &payment_currency,
            payment_rate,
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
        "طلب جديد",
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
        "أنشأ طلباً",
        &order_no,
        &order_no,
    )
    .await?;

    tx.commit().await?;

    db::orders::load_order(pool, &order_no)
        .await?
        .ok_or_else(|| AppError::Internal("Order was saved but could not be loaded".into()))
}
