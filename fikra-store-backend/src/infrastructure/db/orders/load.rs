//! Load stored orders with their lines.

use super::rows::{OrderDto, OrderLineDto};
use crate::domain::catalog::Localized;
use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use sqlx::FromRow;
use uuid::Uuid;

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
    shipping_usd: f64,
    coupon_code: Option<String>,
    coupon_discount_usd: f64,
    personal_discount_pct: f64,
    personal_discount_usd: f64,
    marketer_id: Option<Uuid>,
    marketer_name: Option<String>,
    commission_pct: f64,
    commission_usd: f64,
    commission_status: String,
    created_at: DateTime<Utc>,
    invoice_pdf_token: Option<String>,
    invoice_pdf_ready: bool,
    payment_currency: String,
    payment_rate: f64,
}

#[derive(FromRow)]
struct ItemRow {
    product_id: Option<Uuid>,
    name_ar: String,
    name_en: String,
    unit_usd: f64,
    qty: i32,
    color_name: String,
    color_hex: String,
}

pub async fn load_orders(
    pool: &DbPool,
    user: Option<Uuid>,
    limit: i64,
    offset: i64,
) -> Result<Vec<OrderDto>, sqlx::Error> {
    let rows = sqlx::query_as::<_, OrderRow>(
        "SELECT o.id, o.order_no, o.user_id, o.customer_name, o.customer_phone, o.city, o.address, o.note, o.status, o.payment_status, o.total_usd, o.shipping_usd, o.created_at,
                o.coupon_code, o.coupon_discount_usd, o.personal_discount_pct, o.personal_discount_usd,
                o.marketer_id, mu.full_name AS marketer_name,
                o.commission_pct, o.commission_usd, o.commission_status,
                o.invoice_pdf_token, o.invoice_pdf_ready,
                o.payment_currency, o.payment_rate
         FROM orders o LEFT JOIN users mu ON mu.id = o.marketer_id
         WHERE ($1::uuid IS NULL OR o.user_id = $1)
         ORDER BY o.created_at DESC
         LIMIT $2 OFFSET $3",
    )
    .bind(user)
    .bind(limit)
    .bind(offset)
    .fetch_all(pool)
    .await?;

    let mut orders = Vec::with_capacity(rows.len());
    for row in rows {
        let items = sqlx::query_as::<_, ItemRow>(
            "SELECT product_id, name_ar, name_en, unit_usd, qty, color_name, color_hex FROM order_items WHERE order_id = $1",
        )
        .bind(row.id)
        .fetch_all(pool)
        .await?;
        let lines = items
            .into_iter()
            .map(|item| OrderLineDto {
                product_id: item.product_id.map(|id| id.to_string()).unwrap_or_default(),
                name: Localized {
                    ar: item.name_ar,
                    en: item.name_en,
                },
                unit_usd: item.unit_usd,
                qty: item.qty,
                discount_pct: 0,
                color_name: item.color_name,
                color_hex: item.color_hex,
            })
            .collect();
        orders.push(OrderDto {
            id: row.id.to_string(),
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
            payment_currency: row.payment_currency,
            payment_rate: row.payment_rate,
            payment_method: "cod".to_string(),
            total_usd: row.total_usd,
            shipping_usd: row.shipping_usd,
            coupon_code: row.coupon_code,
            coupon_discount_usd: row.coupon_discount_usd,
            personal_discount_pct: row.personal_discount_pct,
            personal_discount_usd: row.personal_discount_usd,
            marketer_id: row.marketer_id.map(|id| id.to_string()),
            marketer_name: row.marketer_name,
            commission_pct: row.commission_pct,
            commission_usd: row.commission_usd,
            commission_status: row.commission_status,
            created_at: row.created_at.to_rfc3339(),
            invoice_pdf_token: row.invoice_pdf_token,
            invoice_pdf_ready: row.invoice_pdf_ready,
        });
    }
    Ok(orders)
}

pub async fn load_order(pool: &DbPool, no: &str) -> Result<Option<OrderDto>, sqlx::Error> {
    let row = sqlx::query_as::<_, OrderRow>(
        "SELECT o.id, o.order_no, o.user_id, o.customer_name, o.customer_phone, o.city, o.address, o.note, o.status, o.payment_status, o.total_usd, o.shipping_usd, o.created_at,
                o.coupon_code, o.coupon_discount_usd, o.personal_discount_pct, o.personal_discount_usd,
                o.marketer_id, mu.full_name AS marketer_name,
                o.commission_pct, o.commission_usd, o.commission_status,
                o.invoice_pdf_token, o.invoice_pdf_ready,
                o.payment_currency, o.payment_rate
         FROM orders o LEFT JOIN users mu ON mu.id = o.marketer_id
         WHERE o.order_no = $1",
    )
    .bind(no)
    .fetch_optional(pool)
    .await?;
    let Some(row) = row else {
        return Ok(None);
    };
    let items = sqlx::query_as::<_, ItemRow>(
        "SELECT product_id, name_ar, name_en, unit_usd, qty, color_name, color_hex FROM order_items WHERE order_id = $1",
    )
    .bind(row.id)
    .fetch_all(pool)
    .await?;
    Ok(Some(order_from_row(row, items)))
}

pub async fn load_order_by_id(pool: &DbPool, id: Uuid) -> Result<Option<OrderDto>, sqlx::Error> {
    let row = sqlx::query_as::<_, OrderRow>(
        "SELECT o.id, o.order_no, o.user_id, o.customer_name, o.customer_phone, o.city, o.address, o.note, o.status, o.payment_status, o.total_usd, o.shipping_usd, o.created_at,
                o.coupon_code, o.coupon_discount_usd, o.personal_discount_pct, o.personal_discount_usd,
                o.marketer_id, mu.full_name AS marketer_name,
                o.commission_pct, o.commission_usd, o.commission_status,
                o.invoice_pdf_token, o.invoice_pdf_ready,
                o.payment_currency, o.payment_rate
         FROM orders o LEFT JOIN users mu ON mu.id = o.marketer_id
         WHERE o.id = $1",
    )
    .bind(id)
    .fetch_optional(pool)
    .await?;
    let Some(row) = row else {
        return Ok(None);
    };
    let items = sqlx::query_as::<_, ItemRow>(
        "SELECT product_id, name_ar, name_en, unit_usd, qty, color_name, color_hex FROM order_items WHERE order_id = $1",
    )
    .bind(row.id)
    .fetch_all(pool)
    .await?;
    Ok(Some(order_from_row(row, items)))
}

pub async fn load_order_by_idempotency(
    pool: &DbPool,
    user_id: Uuid,
    key: &str,
) -> Result<Option<OrderDto>, sqlx::Error> {
    let Some(row) = sqlx::query_as::<_, OrderRow>(
        "SELECT o.id, o.order_no, o.user_id, o.customer_name, o.customer_phone, o.city, o.address, o.note, o.status, o.payment_status, o.total_usd, o.shipping_usd, o.created_at,
                o.coupon_code, o.coupon_discount_usd, o.personal_discount_pct, o.personal_discount_usd,
                o.marketer_id, mu.full_name AS marketer_name,
                o.commission_pct, o.commission_usd, o.commission_status,
                o.invoice_pdf_token, o.invoice_pdf_ready,
                o.payment_currency, o.payment_rate
         FROM orders o LEFT JOIN users mu ON mu.id = o.marketer_id
         WHERE o.user_id = $1 AND o.idempotency_key = $2
         LIMIT 1",
    )
    .bind(user_id)
    .bind(key)
    .fetch_optional(pool)
    .await?
    else {
        return Ok(None);
    };
    let items = sqlx::query_as::<_, ItemRow>(
        "SELECT product_id, name_ar, name_en, unit_usd, qty, color_name, color_hex FROM order_items WHERE order_id = $1",
    )
    .bind(row.id)
    .fetch_all(pool)
    .await?;
    Ok(Some(order_from_row(row, items)))
}

fn order_from_row(row: OrderRow, items: Vec<ItemRow>) -> OrderDto {
    let lines = items
        .into_iter()
        .map(|item| OrderLineDto {
            product_id: item.product_id.map(|id| id.to_string()).unwrap_or_default(),
            name: Localized {
                ar: item.name_ar,
                en: item.name_en,
            },
            unit_usd: item.unit_usd,
            qty: item.qty,
            discount_pct: 0,
            color_name: item.color_name,
            color_hex: item.color_hex,
        })
        .collect();
    OrderDto {
        id: row.id.to_string(),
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
        payment_currency: row.payment_currency,
        payment_rate: row.payment_rate,
        payment_method: "cod".to_string(),
        total_usd: row.total_usd,
        shipping_usd: row.shipping_usd,
        coupon_code: row.coupon_code,
        coupon_discount_usd: row.coupon_discount_usd,
        personal_discount_pct: row.personal_discount_pct,
        personal_discount_usd: row.personal_discount_usd,
        marketer_id: row.marketer_id.map(|id| id.to_string()),
        marketer_name: row.marketer_name,
        commission_pct: row.commission_pct,
        commission_usd: row.commission_usd,
        commission_status: row.commission_status,
        created_at: row.created_at.to_rfc3339(),
        invoice_pdf_token: row.invoice_pdf_token,
        invoice_pdf_ready: row.invoice_pdf_ready,
    }
}
