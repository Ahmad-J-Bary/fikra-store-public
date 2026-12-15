use crate::auth::{current_user, optional_user};
use crate::errors::AppError;
use crate::state::AppState;
use crate::v1_products::Localized;
use axum::extract::{DefaultBodyLimit, Path, State};
use axum::http::HeaderMap;
use axum::routing::{get, post};
use axum::{Json, Router};
use base64::Engine as _;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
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
}

/// Round a USD amount to two decimals.
pub fn round2(value: f64) -> f64 {
    (value * 100.0).round() / 100.0
}

/// Trim and uppercase a discount code.
pub fn normalize_code(raw: &str) -> String {
    raw.trim().to_uppercase()
}

/// Digits only, for comparing phone numbers.
pub fn digits_only(raw: &str) -> String {
    raw.chars().filter(|c| c.is_ascii_digit()).collect()
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OrderLineDto {
    pub product_id: String,
    pub name: Localized,
    pub unit_usd: f64,
    pub qty: i32,
    pub discount_pct: i32,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OrderDto {
    pub no: String,
    pub customer_id: Option<String>,
    pub customer_name: String,
    pub customer_phone: String,
    pub city: String,
    pub address: String,
    pub note: String,
    pub lines: Vec<OrderLineDto>,
    pub status: String,
    pub payment_status: String,
    pub payment_currency: String,
    pub payment_method: String,
    pub total_usd: f64,
    pub coupon_code: Option<String>,
    pub coupon_discount_usd: f64,
    pub marketer_id: Option<String>,
    pub marketer_name: Option<String>,
    pub commission_pct: f64,
    pub commission_usd: f64,
    pub commission_status: String,
    pub created_at: String,
}

#[derive(FromRow)]
struct OrderRow {
    id: Uuid,
    order_no: String,
    user_id: Option<Uuid>,
    customer_name: String,
    customer_phone: String,
    city: String,
    address: String,
    note: String,
    status: String,
    payment_status: String,
    total_usd: f64,
    coupon_code: Option<String>,
    coupon_discount_usd: f64,
    marketer_id: Option<Uuid>,
    marketer_name: Option<String>,
    commission_pct: f64,
    commission_usd: f64,
    commission_status: String,
    created_at: DateTime<Utc>,
}

#[derive(FromRow)]
struct ItemRow {
    product_id: Option<Uuid>,
    name_ar: String,
    name_en: String,
    unit_usd: f64,
    qty: i32,
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_my_orders).post(create_order))
        .route("/:no", get(get_my_order))
        .route("/:no/whatsapp", post(send_whatsapp_pdf))
        // The order PDF travels as base64 inside the JSON body.
        .layer(DefaultBodyLimit::max(16 * 1024 * 1024))
}

pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_all_orders))
        .route("/:no/status", post(update_status))
}

async fn list_my_orders(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<OrderDto>>, AppError> {
    let user = current_user(&state, &headers).await?;
    Ok(Json(load_orders(&state, Some(user.id)).await?))
}

async fn get_my_order(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(no): Path<String>,
) -> Result<Json<OrderDto>, AppError> {
    let user = current_user(&state, &headers).await?;
    let orders = load_orders(&state, Some(user.id)).await?;
    orders
        .into_iter()
        .find(|o| o.no == no)
        .map(Json)
        .ok_or_else(|| AppError::not_found("Order not found"))
}

pub async fn list_all_orders(State(state): State<AppState>) -> Result<Json<Vec<OrderDto>>, AppError> {
    Ok(Json(load_orders(&state, None).await?))
}

async fn create_order(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<CreateOrderRequest>,
) -> Result<Json<OrderDto>, AppError> {
    let user = optional_user(&state, &headers).await?;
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

    let mut lines: Vec<OrderLineDto> = Vec::new();
    let mut total = 0.0_f64;
    // Storefront sign-in is local (OTP), so the order usually arrives with no
    // session user. Read the type by phone digits, so an approved merchant
    // keeps his half/wholesale type on the order instead of falling to retail.
    let mut customer_id = user.as_ref().map(|u| u.id);
    let tier = if customer_id.is_some() {
        user.as_ref().map(|u| u.price_tier.clone()).unwrap_or_default()
    } else {
        crate::v1_customers::tier_for_phone(&state, &body.phone).await?
    };
    let tier = if tier.is_empty() { "retail".to_string() } else { tier };
    if tier != "retail" {
        let found: Option<Uuid> = sqlx::query_scalar(
            "SELECT id FROM users
             WHERE role = 'customer'
               AND regexp_replace(phone, '[^0-9]', '', 'g') = $1
             ORDER BY created_at LIMIT 1",
        )
        .bind(digits_only(&body.phone))
        .fetch_optional(&mut *tx)
        .await?;
        if let Some(id) = found {
            customer_id = Some(id);
        }
    }

    for item in &body.items {
        if item.qty < 1 {
            return Err(AppError::validation_error("Quantity must be at least 1"));
        }
        type ProductPick = (Uuid, String, String, f64, Option<String>, Option<f64>, String, Option<f64>, Option<f64>, i32, i32, bool, bool, bool, String);
        let product: Option<ProductPick> = sqlx::query_as(
            "SELECT id, name_ar, name_en, price_usd, discount_type, discount_value, availability,
                    wholesale_price_usd, half_wholesale_price_usd, half_wholesale_min_qty,
                    wholesale_min_qty, visible_to_retail, visible_to_half, visible_to_wholesale,
                    category_slug
             FROM products WHERE (id::text = $1 OR slug = $1) AND status = 'active'",
        )
        .bind(&item.product_id)
        .fetch_optional(&mut *tx)
        .await?;

        let (
            id,
            name_ar,
            name_en,
            price,
            discount_type,
            discount_value,
            availability,
            wholesale_price,
            half_wholesale_price,
            half_from,
            wholesale_from,
            visible_to_retail,
            visible_to_half,
            visible_to_wholesale,
            category_slug,
        ) = product.ok_or_else(|| AppError::unavailable("A product in the cart was not found"))?;

        // A product can be hidden from any customer type.
        let allowed = match tier.as_str() {
            "half" => visible_to_half,
            "wholesale" => visible_to_wholesale,
            _ => visible_to_retail,
        };
        if !allowed {
            // The store clears the cart on this code and shows no message.
            return Err(AppError::unavailable(&format!(
                "{name_en} is not available for your account"
            )));
        }

        // A hidden category hides its products from that customer type too.
        let category: Option<(bool, bool, bool, bool)> = sqlx::query_as(
            "SELECT active, visible_to_retail, visible_to_half, visible_to_wholesale
             FROM categories WHERE slug = $1",
        )
        .bind(&category_slug)
        .fetch_optional(&mut *tx)
        .await?;
        if let Some((active, cat_retail, cat_half, cat_wholesale)) = category {
            let category_allowed = active
                && match tier.as_str() {
                    "half" => cat_half,
                    "wholesale" => cat_wholesale,
                    _ => cat_retail,
                };
            if !category_allowed {
                return Err(AppError::unavailable(&format!(
                    "{name_en} is not available for your account"
                )));
            }
        }

        if availability == "soldout" {
            return Err(AppError::validation_error(&format!(
                "{name_en} is sold out"
            )));
        }

        let retail_unit = match (discount_type.as_deref(), discount_value) {
            (Some("percent"), Some(value)) => price * (1.0 - value / 100.0),
            (Some(_), Some(value)) => (price - value).max(0.0),
            _ => price,
        };
        // The admin sets a quantity range per product for each tier.
        // From wholesale_min_qty the wholesale price applies, before it the half price.
        let unit = match tier.as_str() {
            "retail" => retail_unit,
            _ => {
                if item.qty >= wholesale_from {
                    wholesale_price.or(half_wholesale_price).unwrap_or(retail_unit)
                } else if item.qty >= half_from {
                    half_wholesale_price.or(wholesale_price).unwrap_or(retail_unit)
                } else {
                    retail_unit
                }
            }
        };
        let pct = if price > 0.0 {
            ((1.0 - unit / price) * 100.0).round() as i32
        } else {
            0
        };

        total += unit * item.qty as f64;
        lines.push(OrderLineDto {
            product_id: id.to_string(),
            name: Localized { ar: name_ar, en: name_en },
            unit_usd: (unit * 100.0).round() / 100.0,
            qty: item.qty,
            discount_pct: pct,
        });
    }

    // A discount code is checked here, never trusted from the browser.
    let mut coupon_code: Option<String> = None;
    let mut coupon_discount = 0.0_f64;
    let mut marketer: Option<(Uuid, f64)> = None;
    let mut commission_usd = 0.0_f64;

    if let Some(raw) = body.discount_code.as_deref() {
        let code = normalize_code(raw);
        if !code.is_empty() {
            let found: Option<(Uuid, String, f64, f64)> = sqlx::query_as(
                "SELECT m.user_id, u.phone, m.customer_discount_pct, m.commission_pct
                 FROM marketers m JOIN users u ON u.id = m.user_id
                 WHERE upper(m.code) = $1 AND m.status = 'active' AND u.is_active = TRUE",
            )
            .bind(&code)
            .fetch_optional(&mut *tx)
            .await?;
            let (marketer_id, marketer_phone, discount_pct, commission_pct) =
                found.ok_or_else(|| AppError::coupon("Invalid discount code"))?;
            if !discount_pct.is_finite() || discount_pct <= 0.0 {
                return Err(AppError::coupon("Invalid discount code"));
            }
            if digits_only(&body.phone) == digits_only(&marketer_phone) {
                return Err(AppError::coupon("You cannot use your own discount code"));
            }
            coupon_discount = round2(total * discount_pct / 100.0);
            total = (total - coupon_discount).max(0.0);
            commission_usd = round2(total * commission_pct / 100.0);
            coupon_code = Some(code);
            marketer = Some((marketer_id, commission_pct));
        }
    }
    let marketer_id = marketer.map(|(id, _)| id);
    let commission_pct = marketer.map(|(_, pct)| pct).unwrap_or(0.0);
    let commission_status = if marketer.is_some() { "pending" } else { "none" };

    let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM orders")
        .fetch_one(&mut *tx)
        .await?;
    let order_no = format!("FK-{}", 102401 + count);
    let order_id = Uuid::new_v4();

    sqlx::query(
        "INSERT INTO orders (id, order_no, user_id, customer_name, customer_phone, city, address, note, total_usd,
                             coupon_code, coupon_discount_usd, marketer_id, commission_pct, commission_usd, commission_status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)",
    )
    .bind(order_id)
    .bind(&order_no)
    .bind(customer_id)
    .bind(body.name.trim())
    .bind(body.phone.trim())
    .bind(body.city.trim())
    .bind(body.address.trim())
    .bind(body.note.trim())
    .bind(round2(total))
    .bind(&coupon_code)
    .bind(round2(coupon_discount))
    .bind(marketer_id)
    .bind(round2(commission_pct))
    .bind(round2(commission_usd))
    .bind(commission_status)
    .execute(&mut *tx)
    .await?;

    for line in &lines {
        sqlx::query(
            "INSERT INTO order_items (id, order_id, product_id, name_ar, name_en, unit_usd, qty)
             VALUES ($1,$2,$3,$4,$5,$6,$7)",
        )
        .bind(Uuid::new_v4())
        .bind(order_id)
        .bind(Uuid::parse_str(&line.product_id).ok())
        .bind(&line.name.ar)
        .bind(&line.name.en)
        .bind(line.unit_usd)
        .bind(line.qty)
        .execute(&mut *tx)
        .await?;
    }

    crate::v1_notifications::push(
        &mut *tx,
        "order",
        "طلب جديد",
        "New order",
        &format!("{} · {}", body.name.trim(), order_no),
        &format!("{} · {}", body.name.trim(), order_no),
        &format!("/admin/orders/{}", order_no),
    )
    .await?;

    crate::v1_notifications::log(
        &mut *tx,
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
    let mut items_text = String::new();
    for line in &lines {
        items_text.push_str(&format!(
            "• {} × {} — ${:.2}\n",
            line.name.ar, line.qty, line.unit_usd
        ));
    }
    let total_text = round2(total);
    let coupon_line = match &coupon_code {
        Some(code) if coupon_discount > 0.0 => {
            format!("خصم الكوبون ({code}): -${:.2}\n", round2(coupon_discount))
        }
        _ => String::new(),
    };
    let mut text = format!(
        "طلب جديد في المتجر\nرقم الطلب: {order_no}\nالزبون: {}\nالهاتف: {}\nالمدينة: {}\nالعنوان: {}\n\nالمنتجات:\n{items_text}{coupon_line}الإجمالي: ${total_text:.2}",
        body.name.trim(),
        body.phone.trim(),
        body.city.trim(),
        body.address.trim(),
    );
    let note = body.note.trim();
    if !note.is_empty() {
        text.push_str(&format!("\nملاحظة: {note}"));
    }
    let notify_pool = pool.clone();
    let notify_no = order_no.clone();
    tokio::spawn(async move {
        match crate::v1_whatsapp::send_text_to_owner(&notify_pool, &text).await {
            Ok(true) => tracing::info!("WhatsApp order message sent for {notify_no}"),
            Ok(false) => tracing::debug!("WhatsApp is not configured; no message sent for {notify_no}"),
            Err(err) => tracing::warn!("WhatsApp order message failed for {notify_no}: {err}"),
        }
    });

    let orders = load_orders(&state, None).await?;
    orders
        .into_iter()
        .find(|o| o.no == order_no)
        .map(Json)
        .ok_or_else(|| AppError::Internal("Order was saved but could not be loaded".into()))
}

async fn update_status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(no): Path<String>,
    Json(body): Json<StatusRequest>,
) -> Result<Json<OrderDto>, AppError> {
    let admin = crate::auth::current_admin(&state, &headers).await?;
    const ALLOWED: [&str; 4] = ["new", "confirmed", "completed", "cancelled"];
    if !ALLOWED.contains(&body.status.as_str()) {
        return Err(AppError::validation_error("Unknown order status"));
    }

    let pool = state.db()?;
    let affected = sqlx::query("UPDATE orders SET status = $1 WHERE order_no = $2")
        .bind(&body.status)
        .bind(&no)
        .execute(pool)
        .await?
        .rows_affected();
    if affected == 0 {
        return Err(AppError::not_found("Order not found"));
    }

    // Commission: earned when the order is done, void when it is cancelled.
    match body.status.as_str() {
        "completed" => {
            sqlx::query(
                "UPDATE orders SET commission_status = 'earned'
                 WHERE order_no = $1 AND commission_status = 'pending'",
            )
            .bind(&no)
            .execute(pool)
            .await?;
        }
        "cancelled" => {
            sqlx::query(
                "UPDATE orders SET commission_status = 'void'
                 WHERE order_no = $1 AND commission_status IN ('pending','earned')",
            )
            .bind(&no)
            .execute(pool)
            .await?;
        }
        _ => {}
    }

    let mut conn = pool.acquire().await?;
    crate::v1_notifications::log(
        &mut conn,
        &admin.email,
        "order",
        "غيّر حالة الطلب",
        "Changed order status",
        &no,
        &no,
    )
    .await?;
    drop(conn);

    let orders = load_orders(&state, None).await?;
    orders
        .into_iter()
        .find(|o| o.no == no)
        .map(Json)
        .ok_or_else(|| AppError::not_found("Order not found"))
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

/// Sends the order PDF file to the store owner on WhatsApp.
async fn send_whatsapp_pdf(
    State(state): State<AppState>,
    Path(no): Path<String>,
    Json(body): Json<WhatsAppPdfRequest>,
) -> Result<Json<WhatsAppPdfResult>, AppError> {
    let pool = state.db()?;
    let order: Option<(String, String, f64)> = sqlx::query_as(
        "SELECT customer_name, customer_phone, total_usd FROM orders WHERE order_no = $1",
    )
    .bind(&no)
    .fetch_optional(pool)
    .await?;
    let (customer_name, customer_phone, total_usd) =
        order.ok_or_else(|| AppError::not_found("Order not found"))?;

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
    if !crate::v1_whatsapp::is_configured() {
        return Ok(Json(WhatsAppPdfResult {
            sent: false,
            configured: false,
            error: None,
        }));
    }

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

    match crate::v1_whatsapp::send_document_to_owner(pool, bytes, &clean_name, &caption).await {
        Ok(sent) => Ok(Json(WhatsAppPdfResult {
            sent,
            configured: true,
            error: None,
        })),
        Err(err) => {
            tracing::warn!("WhatsApp order PDF failed for {no}: {err}");
            Ok(Json(WhatsAppPdfResult {
                sent: false,
                configured: true,
                error: Some(err),
            }))
        }
    }
}

/// Load orders, newest first. `user` limits the result to one customer.
pub async fn load_orders(state: &AppState, user: Option<Uuid>) -> Result<Vec<OrderDto>, AppError> {
    let pool = state.db()?;
    let rows = sqlx::query_as::<_, OrderRow>(
        "SELECT o.id, o.order_no, o.user_id, o.customer_name, o.customer_phone, o.city, o.address, o.note, o.status, o.payment_status, o.total_usd, o.created_at,
                o.coupon_code, o.coupon_discount_usd, o.marketer_id, mu.full_name AS marketer_name,
                o.commission_pct, o.commission_usd, o.commission_status
         FROM orders o LEFT JOIN users mu ON mu.id = o.marketer_id
         WHERE ($1::uuid IS NULL OR o.user_id = $1)
         ORDER BY o.created_at DESC",
    )
    .bind(user)
    .fetch_all(pool)
    .await?;

    let mut orders = Vec::with_capacity(rows.len());
    for row in rows {
        let items = sqlx::query_as::<_, ItemRow>(
            "SELECT product_id, name_ar, name_en, unit_usd, qty FROM order_items WHERE order_id = $1",
        )
        .bind(row.id)
        .fetch_all(pool)
        .await?;

        let lines = items
            .into_iter()
            .map(|item| OrderLineDto {
                product_id: item.product_id.map(|id| id.to_string()).unwrap_or_default(),
                name: Localized { ar: item.name_ar, en: item.name_en },
                unit_usd: item.unit_usd,
                qty: item.qty,
                discount_pct: 0,
            })
            .collect();

        let created_at = row.created_at.to_rfc3339();
        orders.push(OrderDto {
            no: row.order_no,
            customer_id: row.user_id.map(|id| id.to_string()),
            customer_name: row.customer_name,
            customer_phone: row.customer_phone,
            city: row.city,
            address: row.address,
            note: row.note,
            lines,
            status: row.status,
            payment_status: row.payment_status,
            payment_currency: "USD".to_string(),
            payment_method: "cod".to_string(),
            total_usd: row.total_usd,
            coupon_code: row.coupon_code,
            coupon_discount_usd: row.coupon_discount_usd,
            marketer_id: row.marketer_id.map(|id| id.to_string()),
            marketer_name: row.marketer_name,
            commission_pct: row.commission_pct,
            commission_usd: row.commission_usd,
            commission_status: row.commission_status,
            created_at,
        });
    }
    Ok(orders)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rounds_money_to_two_decimals() {
        assert_eq!(round2(4.745), 4.75);
        assert_eq!(round2(95.0), 95.0);
    }

    #[test]
    fn normalizes_codes_and_phones() {
        assert_eq!(normalize_code(" sara10 "), "SARA10");
        assert_eq!(digits_only("+963 900-000"), "963900000");
    }
}
