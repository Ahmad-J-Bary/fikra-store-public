use crate::domain::catalog::Localized;
use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::{FromRow, Postgres, Transaction};
use uuid::Uuid;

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

/// A product row needed to price an incoming order line.
pub struct ProductPick {
    pub id: Uuid,
    pub name_ar: String,
    pub name_en: String,
    pub price_usd: f64,
    pub discount_type: Option<String>,
    pub discount_value: Option<f64>,
    pub availability: String,
    pub wholesale_price_usd: Option<f64>,
    pub half_wholesale_price_usd: Option<f64>,
    pub half_wholesale_min_qty: i32,
    pub wholesale_min_qty: i32,
    pub visible_to_retail: bool,
    pub visible_to_half: bool,
    pub visible_to_wholesale: bool,
    pub category_slug: String,
}

/// A marketer found by discount code.
pub struct MarketerCode {
    pub user_id: Uuid,
    pub phone: String,
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
}

pub struct NewOrder<'a> {
    pub order_no: &'a str,
    pub user_id: Option<Uuid>,
    pub customer_name: &'a str,
    pub customer_phone: &'a str,
    pub city: &'a str,
    pub address: &'a str,
    pub note: &'a str,
    pub total_usd: f64,
    pub coupon_code: Option<&'a str>,
    pub coupon_discount_usd: f64,
    pub marketer_id: Option<Uuid>,
    pub commission_pct: f64,
    pub commission_usd: f64,
    pub commission_status: &'a str,
}

pub async fn load_orders(
    pool: &DbPool,
    user: Option<Uuid>,
) -> Result<Vec<OrderDto>, sqlx::Error> {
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
            created_at: row.created_at.to_rfc3339(),
        });
    }
    Ok(orders)
}

pub async fn load_order(pool: &DbPool, no: &str) -> Result<Option<OrderDto>, sqlx::Error> {
    Ok(load_orders(pool, None).await?.into_iter().find(|o| o.no == no))
}

/// Atomic sequence value for the next order number.
pub async fn next_order_sequence(tx: &mut Transaction<'_, Postgres>) -> Result<i64, sqlx::Error> {
    sqlx::query_scalar("SELECT nextval('order_number_seq')")
        .fetch_one(&mut **tx)
        .await
}

pub async fn find_customer_by_phone(
    tx: &mut Transaction<'_, Postgres>,
    digits: &str,
) -> Result<Option<Uuid>, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT id FROM users
         WHERE role = 'customer'
           AND regexp_replace(phone, '[^0-9]', '', 'g') = $1
         ORDER BY created_at LIMIT 1",
    )
    .bind(digits)
    .fetch_optional(&mut **tx)
    .await
}

pub async fn find_product(
    tx: &mut Transaction<'_, Postgres>,
    key: &str,
) -> Result<Option<ProductPick>, sqlx::Error> {
    type Pick = (Uuid, String, String, f64, Option<String>, Option<f64>, String, Option<f64>, Option<f64>, i32, i32, bool, bool, bool, String);
    let product: Option<Pick> = sqlx::query_as(
        "SELECT id, name_ar, name_en, price_usd, discount_type, discount_value, availability,
                wholesale_price_usd, half_wholesale_price_usd, half_wholesale_min_qty,
                wholesale_min_qty, visible_to_retail, visible_to_half, visible_to_wholesale,
                category_slug
         FROM products WHERE (id::text = $1 OR slug = $1) AND status = 'active'",
    )
    .bind(key)
    .fetch_optional(&mut **tx)
    .await?;
    Ok(product.map(
        |(
            id,
            name_ar,
            name_en,
            price_usd,
            discount_type,
            discount_value,
            availability,
            wholesale_price_usd,
            half_wholesale_price_usd,
            half_wholesale_min_qty,
            wholesale_min_qty,
            visible_to_retail,
            visible_to_half,
            visible_to_wholesale,
            category_slug,
        )| ProductPick {
            id,
            name_ar,
            name_en,
            price_usd,
            discount_type,
            discount_value,
            availability,
            wholesale_price_usd,
            half_wholesale_price_usd,
            half_wholesale_min_qty,
            wholesale_min_qty,
            visible_to_retail,
            visible_to_half,
            visible_to_wholesale,
            category_slug,
        },
    ))
}

pub async fn find_category_visibility(
    tx: &mut Transaction<'_, Postgres>,
    slug: &str,
) -> Result<Option<(bool, bool, bool, bool)>, sqlx::Error> {
    sqlx::query_as(
        "SELECT active, visible_to_retail, visible_to_half, visible_to_wholesale
         FROM categories WHERE slug = $1",
    )
    .bind(slug)
    .fetch_optional(&mut **tx)
    .await
}

pub async fn find_marketer_by_code(
    tx: &mut Transaction<'_, Postgres>,
    code: &str,
) -> Result<Option<MarketerCode>, sqlx::Error> {
    let found: Option<(Uuid, String, f64, f64)> = sqlx::query_as(
        "SELECT m.user_id, u.phone, m.customer_discount_pct, m.commission_pct
         FROM marketers m JOIN users u ON u.id = m.user_id
         WHERE upper(m.code) = $1 AND m.status = 'active' AND u.is_active = TRUE",
    )
    .bind(code)
    .fetch_optional(&mut **tx)
    .await?;
    Ok(found.map(|(user_id, phone, customer_discount_pct, commission_pct)| MarketerCode {
        user_id,
        phone,
        customer_discount_pct,
        commission_pct,
    }))
}

pub async fn insert_order(
    tx: &mut Transaction<'_, Postgres>,
    id: Uuid,
    order: &NewOrder<'_>,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO orders (id, order_no, user_id, customer_name, customer_phone, city, address, note, total_usd,
                             coupon_code, coupon_discount_usd, marketer_id, commission_pct, commission_usd, commission_status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)",
    )
    .bind(id)
    .bind(order.order_no)
    .bind(order.user_id)
    .bind(order.customer_name)
    .bind(order.customer_phone)
    .bind(order.city)
    .bind(order.address)
    .bind(order.note)
    .bind(order.total_usd)
    .bind(order.coupon_code)
    .bind(order.coupon_discount_usd)
    .bind(order.marketer_id)
    .bind(order.commission_pct)
    .bind(order.commission_usd)
    .bind(order.commission_status)
    .execute(&mut **tx)
    .await?;
    Ok(())
}

pub async fn insert_order_item(
    tx: &mut Transaction<'_, Postgres>,
    order_id: Uuid,
    line: &OrderLineDto,
) -> Result<(), sqlx::Error> {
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
    .execute(&mut **tx)
    .await?;
    Ok(())
}

pub async fn set_order_status(
    pool: &DbPool,
    no: &str,
    status: &str,
) -> Result<u64, sqlx::Error> {
    let affected = sqlx::query("UPDATE orders SET status = $1 WHERE order_no = $2")
        .bind(status)
        .bind(no)
        .execute(pool)
        .await?
        .rows_affected();
    if affected == 0 {
        return Ok(0);
    }
    // Commission: earned when the order is done, void when it is cancelled.
    match status {
        "completed" => {
            sqlx::query(
                "UPDATE orders SET commission_status = 'earned'
                 WHERE order_no = $1 AND commission_status = 'pending'",
            )
            .bind(no)
            .execute(pool)
            .await?;
        }
        "cancelled" => {
            sqlx::query(
                "UPDATE orders SET commission_status = 'void'
                 WHERE order_no = $1 AND commission_status IN ('pending','earned')",
            )
            .bind(no)
            .execute(pool)
            .await?;
        }
        _ => {}
    }
    Ok(affected)
}

/// Name, phone and total of one order, for the WhatsApp PDF caption.
pub async fn order_summary(
    pool: &DbPool,
    no: &str,
) -> Result<Option<(String, String, f64)>, sqlx::Error> {
    sqlx::query_as("SELECT customer_name, customer_phone, total_usd FROM orders WHERE order_no = $1")
        .bind(no)
        .fetch_optional(pool)
        .await
}
