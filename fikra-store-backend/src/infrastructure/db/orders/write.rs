//! Insert an order and move its status.

use super::rows::{NewOrder, OrderLineDto};
use crate::infrastructure::db::DbPool;
use sqlx::{Postgres, Transaction};
use uuid::Uuid;

pub async fn insert_order(
    tx: &mut Transaction<'_, Postgres>,
    id: Uuid,
    order: &NewOrder<'_>,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO orders (id, order_no, user_id, customer_name, customer_phone, city, address, note, total_usd,
                             shipping_usd, coupon_code, coupon_discount_usd, personal_discount_pct, personal_discount_usd,
                             marketer_id, commission_pct, commission_usd, commission_status,
                             invoice_pdf_token, payment_currency, payment_rate, idempotency_key)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)",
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
    .bind(order.shipping_usd)
    .bind(order.coupon_code)
    .bind(order.coupon_discount_usd)
    .bind(order.personal_discount_pct)
    .bind(order.personal_discount_usd)
    .bind(order.marketer_id)
    .bind(order.commission_pct)
    .bind(order.commission_usd)
    .bind(order.commission_status)
    .bind(order.invoice_pdf_token)
    .bind(order.payment_currency)
    .bind(order.payment_rate)
    .bind(order.idempotency_key)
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
        "INSERT INTO order_items (id, order_id, product_id, name_ar, name_en, unit_usd, qty, color_name, color_hex)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
    )
    .bind(Uuid::new_v4())
    .bind(order_id)
    .bind(Uuid::parse_str(&line.product_id).ok())
    .bind(&line.name.ar)
    .bind(&line.name.en)
    .bind(line.unit_usd)
    .bind(line.qty)
    .bind(&line.color_name)
    .bind(&line.color_hex)
    .execute(&mut **tx)
    .await?;
    Ok(())
}

pub async fn set_order_status(
    pool: &DbPool,
    no: &str,
    from: &str,
    status: &str,
) -> Result<u64, sqlx::Error> {
    let affected = sqlx::query("UPDATE orders SET status = $1 WHERE order_no = $2 AND status = $3")
        .bind(status)
        .bind(no)
        .bind(from)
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
    sqlx::query_as(
        "SELECT customer_name, customer_phone, total_usd FROM orders WHERE order_no = $1",
    )
    .bind(no)
    .fetch_optional(pool)
    .await
}

pub async fn set_order_payment(
    pool: &DbPool,
    no: &str,
    payment_status: &str,
) -> Result<u64, sqlx::Error> {
    let affected = sqlx::query("UPDATE orders SET payment_status = $1 WHERE order_no = $2")
        .bind(payment_status)
        .bind(no)
        .execute(pool)
        .await?
        .rows_affected();
    Ok(affected)
}

pub async fn set_invoice_pdf_token(
    pool: &DbPool,
    order_no: &str,
    token: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE orders SET invoice_pdf_token = $2 WHERE order_no = $1")
        .bind(order_no)
        .bind(token)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn mark_invoice_pdf_ready(pool: &DbPool, order_no: &str) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE orders SET invoice_pdf_ready = TRUE WHERE order_no = $1")
        .bind(order_no)
        .execute(pool)
        .await?;
    Ok(())
}
