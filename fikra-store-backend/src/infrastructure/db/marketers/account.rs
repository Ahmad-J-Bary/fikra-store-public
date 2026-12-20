//! The marketer's own account: signup, login, and the personal dashboard.

use super::rows::{CodeInfo, MarketerMe, MarketerOrder, MarketerStats, NewMarketer};
use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(FromRow)]
struct MeRow {
    id: Uuid,
    full_name: String,
    phone: String,
    code: String,
    status: String,
    customer_discount_pct: f64,
    commission_pct: f64,
    created_at: DateTime<Utc>,
}

#[derive(FromRow)]
struct OrderRow {
    order_no: String,
    created_at: DateTime<Utc>,
    status: String,
    total_usd: f64,
    coupon_discount_usd: f64,
    commission_usd: f64,
    commission_status: String,
}

pub async fn account_taken(pool: &DbPool, email: &str) -> Result<bool, sqlx::Error> {
    let taken: Option<Uuid> = sqlx::query_scalar("SELECT id FROM users WHERE email = $1 LIMIT 1")
        .bind(email)
        .fetch_optional(pool)
        .await?;
    Ok(taken.is_some())
}

/// True when this phone already belongs to a marketer account.
pub async fn marketer_phone_taken(pool: &DbPool, phone: &str) -> Result<bool, sqlx::Error> {
    let taken: Option<Uuid> = sqlx::query_scalar(
        "SELECT id FROM users
         WHERE role = 'marketer'
           AND regexp_replace(phone, '[^0-9]', '', 'g') = regexp_replace($1, '[^0-9]', '', 'g')
         LIMIT 1",
    )
    .bind(phone)
    .fetch_optional(pool)
    .await?;
    Ok(taken.is_some())
}

pub async fn default_rates(pool: &DbPool) -> Result<(f64, f64), sqlx::Error> {
    let defaults: Option<(f64, f64)> = sqlx::query_as(
        "SELECT customer_discount_pct, commission_pct FROM marketer_defaults WHERE id = TRUE",
    )
    .fetch_optional(pool)
    .await?;
    Ok(defaults.unwrap_or((5.0, 5.0)))
}

pub async fn insert_marketer(
    pool: &DbPool,
    body: &NewMarketer<'_>,
    discount_pct: f64,
    commission_pct: f64,
) -> Result<(), sqlx::Error> {
    let mut tx = pool.begin().await?;
    sqlx::query(
        "INSERT INTO users (id, email, password_hash, full_name, phone, role)
         VALUES ($1,$2,$3,$4,$5,'marketer')",
    )
    .bind(body.id)
    .bind(body.email)
    .bind(body.password_hash)
    .bind(body.full_name)
    .bind(body.phone)
    .execute(&mut *tx)
    .await?;
    sqlx::query(
        "INSERT INTO marketers (user_id, status, customer_discount_pct, commission_pct, instagram, whatsapp, note)
         VALUES ($1, 'pending', $2, $3, $4, $5, $6)",
    )
    .bind(body.id)
    .bind(discount_pct)
    .bind(commission_pct)
    .bind(body.instagram)
    .bind(body.whatsapp)
    .bind(body.note)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(())
}

pub async fn find_marketer_login(
    pool: &DbPool,
    email: &str,
) -> Result<Option<(Uuid, String)>, sqlx::Error> {
    sqlx::query_as(
        "SELECT id, password_hash FROM users
         WHERE role = 'marketer' AND is_active = TRUE AND email = $1",
    )
    .bind(email)
    .fetch_optional(pool)
    .await
}

pub async fn load_me(pool: &DbPool, id: Uuid) -> Result<Option<MarketerMe>, sqlx::Error> {
    let Some(row) = sqlx::query_as::<_, MeRow>(
        "SELECT u.id, u.full_name, u.phone, m.code, m.status, m.customer_discount_pct, m.commission_pct, m.created_at
         FROM marketers m JOIN users u ON u.id = m.user_id
         WHERE m.user_id = $1",
    )
    .bind(id)
    .fetch_optional(pool)
    .await?
    else {
        return Ok(None);
    };
    let rows = sqlx::query_as::<_, OrderRow>(
        "SELECT order_no, created_at, status, total_usd, coupon_discount_usd, commission_usd, commission_status
         FROM orders WHERE marketer_id = $1 ORDER BY created_at DESC",
    )
    .bind(id)
    .fetch_all(pool)
    .await?;
    let mut stats = MarketerStats::default();
    let mut orders = Vec::with_capacity(rows.len());
    for item in rows {
        // Cancelled orders are not sales and do not count as orders.
        if item.status != "cancelled" {
            stats.orders_count += 1;
            stats.orders_total_usd += item.total_usd;
        }
        match item.commission_status.as_str() {
            "pending" => stats.pending_usd += item.commission_usd,
            "earned" => stats.earned_usd += item.commission_usd,
            "paid" => stats.paid_usd += item.commission_usd,
            _ => {}
        }
        orders.push(MarketerOrder {
            no: item.order_no,
            created_at: item.created_at.to_rfc3339(),
            status: item.status,
            total_usd: item.total_usd,
            coupon_discount_usd: item.coupon_discount_usd,
            commission_usd: item.commission_usd,
            commission_status: item.commission_status,
        });
    }
    stats.orders_total_usd = crate::domain::customers::round2(stats.orders_total_usd);
    stats.pending_usd = crate::domain::customers::round2(stats.pending_usd);
    stats.earned_usd = crate::domain::customers::round2(stats.earned_usd);
    stats.paid_usd = crate::domain::customers::round2(stats.paid_usd);
    Ok(Some(MarketerMe {
        id: row.id.to_string(),
        full_name: row.full_name,
        phone: row.phone,
        code: row.code,
        status: row.status,
        customer_discount_pct: row.customer_discount_pct,
        commission_pct: row.commission_pct,
        created_at: row.created_at.to_rfc3339(),
        stats,
        orders,
    }))
}

pub async fn code_info(pool: &DbPool, code: &str) -> Result<Option<CodeInfo>, sqlx::Error> {
    let row: Option<(String, f64)> = sqlx::query_as(
        "SELECT upper(m.code), m.customer_discount_pct
         FROM marketers m JOIN users u ON u.id = m.user_id
         WHERE upper(m.code) = $1 AND m.status = 'active' AND u.is_active = TRUE
           AND m.customer_discount_pct > 0",
    )
    .bind(code)
    .fetch_optional(pool)
    .await?;
    Ok(row.map(|(code, customer_discount_pct)| CodeInfo {
        code,
        customer_discount_pct,
    }))
}
