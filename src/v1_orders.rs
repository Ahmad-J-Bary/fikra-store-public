use crate::auth::{current_user, optional_user};
use crate::errors::AppError;
use crate::state::AppState;
use crate::v1_products::Localized;
use axum::extract::{Path, State};
use axum::http::HeaderMap;
use axum::routing::{get, post};
use axum::{Json, Router};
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
    let tier = user
        .as_ref()
        .map(|u| u.price_tier.clone())
        .unwrap_or_else(|| "retail".to_string());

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

    let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM orders")
        .fetch_one(&mut *tx)
        .await?;
    let order_no = format!("FK-{}", 102401 + count);
    let order_id = Uuid::new_v4();

    sqlx::query(
        "INSERT INTO orders (id, order_no, user_id, customer_name, customer_phone, city, address, note, total_usd)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
    )
    .bind(order_id)
    .bind(&order_no)
    .bind(user.as_ref().map(|u| u.id))
    .bind(body.name.trim())
    .bind(body.phone.trim())
    .bind(body.city.trim())
    .bind(body.address.trim())
    .bind(body.note.trim())
    .bind((total * 100.0).round() / 100.0)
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
    const ALLOWED: [&str; 6] = ["new", "confirmed", "preparing", "ready", "completed", "cancelled"];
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

/// Load orders, newest first. `user` limits the result to one customer.
pub async fn load_orders(state: &AppState, user: Option<Uuid>) -> Result<Vec<OrderDto>, AppError> {
    let pool = state.db()?;
    let rows = sqlx::query_as::<_, OrderRow>(
        "SELECT id, order_no, user_id, customer_name, customer_phone, city, address, note, status, payment_status, total_usd, created_at
         FROM orders
         WHERE ($1::uuid IS NULL OR user_id = $1)
         ORDER BY created_at DESC",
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
            created_at,
        });
    }
    Ok(orders)
}
