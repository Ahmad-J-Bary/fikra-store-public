//! Admin queries and commands for marketers.

use super::rows::{
    DefaultsDto, MarketerAdminDbRow, MarketerAdminDetail, MarketerAdminOrder, MarketerAdminRow,
};
use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(FromRow)]
struct AdminOrderRow {
    order_no: String,
    created_at: DateTime<Utc>,
    status: String,
    customer_name: String,
    total_usd: f64,
    coupon_discount_usd: f64,
    commission_usd: f64,
    commission_status: String,
    commission_paid_at: Option<DateTime<Utc>>,
}

const ADMIN_SELECT: &str = "SELECT u.id, u.full_name, u.phone, m.code, m.status,
        m.customer_discount_pct, m.commission_pct, m.personal_discount_pct, m.personal_discount_enabled,
        m.code_active, m.code_starts_at, m.code_ends_at, m.instagram, m.whatsapp, m.note,
        m.channels, m.profile_link, m.payout_methods, m.payout_fav, m.created_at,
        COALESCE(s.orders_count, 0) AS orders_count,
        COALESCE(s.orders_total, 0) AS orders_total_usd,
        COALESCE(s.pending, 0) AS pending_usd,
        COALESCE(s.earned, 0) AS earned_usd,
        COALESCE(s.paid, 0) AS paid_usd
 FROM marketers m
 JOIN users u ON u.id = m.user_id
 LEFT JOIN LATERAL (
     SELECT COUNT(*)::BIGINT AS orders_count,
            COALESCE(SUM(o.total_usd), 0)::DOUBLE PRECISION AS orders_total,
            COALESCE(SUM(CASE WHEN o.commission_status = 'pending' THEN o.commission_usd ELSE 0 END), 0)::DOUBLE PRECISION AS pending,
            COALESCE(SUM(CASE WHEN o.commission_status = 'earned' THEN o.commission_usd ELSE 0 END), 0)::DOUBLE PRECISION AS earned,
            COALESCE(SUM(CASE WHEN o.commission_status = 'paid' THEN o.commission_usd ELSE 0 END), 0)::DOUBLE PRECISION AS paid
     FROM orders o WHERE o.marketer_id = m.user_id AND o.status <> 'cancelled'
 ) s ON TRUE";

pub async fn list_marketers(
    pool: &DbPool,
    limit: i64,
    offset: i64,
) -> Result<Vec<MarketerAdminRow>, sqlx::Error> {
    let rows = sqlx::query_as::<_, MarketerAdminDbRow>(&format!(
        "{ADMIN_SELECT}
         ORDER BY CASE m.status WHEN 'pending' THEN 0 WHEN 'active' THEN 1 ELSE 2 END, m.created_at DESC
         LIMIT $1 OFFSET $2"
    ))
    .bind(limit)
    .bind(offset)
    .fetch_all(pool)
    .await?;
    Ok(rows.into_iter().map(MarketerAdminRow::from).collect())
}

pub async fn marketer_detail(
    pool: &DbPool,
    id: Uuid,
) -> Result<Option<MarketerAdminDetail>, sqlx::Error> {
    let Some(row) =
        sqlx::query_as::<_, MarketerAdminDbRow>(&format!("{ADMIN_SELECT} WHERE m.user_id = $1"))
            .bind(id)
            .fetch_optional(pool)
            .await?
    else {
        return Ok(None);
    };
    let orders = sqlx::query_as::<_, AdminOrderRow>(
        "SELECT order_no, created_at, status, customer_name, total_usd, coupon_discount_usd,
                commission_usd, commission_status, commission_paid_at
         FROM orders WHERE marketer_id = $1 ORDER BY created_at DESC",
    )
    .bind(id)
    .fetch_all(pool)
    .await?;
    Ok(Some(MarketerAdminDetail {
        marketer: row.into(),
        orders: orders
            .into_iter()
            .map(|o| MarketerAdminOrder {
                no: o.order_no,
                created_at: o.created_at.to_rfc3339(),
                status: o.status,
                customer_name: o.customer_name,
                total_usd: o.total_usd,
                coupon_discount_usd: o.coupon_discount_usd,
                commission_usd: o.commission_usd,
                commission_status: o.commission_status,
                commission_paid_at: o.commission_paid_at.map(|d| d.to_rfc3339()),
            })
            .collect(),
    }))
}

pub async fn save_defaults(
    pool: &DbPool,
    discount: f64,
    commission: f64,
) -> Result<DefaultsDto, sqlx::Error> {
    sqlx::query_as::<_, DefaultsDto>(
        "INSERT INTO marketer_defaults (id, customer_discount_pct, commission_pct)
         VALUES (TRUE, $1, $2)
         ON CONFLICT (id) DO UPDATE
           SET customer_discount_pct = EXCLUDED.customer_discount_pct,
               commission_pct = EXCLUDED.commission_pct
         RETURNING customer_discount_pct, commission_pct",
    )
    .bind(discount)
    .bind(commission)
    .fetch_one(pool)
    .await
}

pub async fn ensure_marketer(pool: &DbPool, id: Uuid) -> Result<bool, sqlx::Error> {
    let exists: Option<Uuid> =
        sqlx::query_scalar("SELECT user_id FROM marketers WHERE user_id = $1")
            .bind(id)
            .fetch_optional(pool)
            .await?;
    Ok(exists.is_some())
}

pub async fn code_taken(pool: &DbPool, code: &str, owner: Uuid) -> Result<bool, sqlx::Error> {
    let taken: Option<Uuid> = sqlx::query_scalar(
        "SELECT user_id FROM marketers WHERE upper(code) = $1 AND user_id <> $2",
    )
    .bind(code)
    .bind(owner)
    .fetch_optional(pool)
    .await?;
    Ok(taken.is_some())
}

pub async fn approve(
    pool: &DbPool,
    id: Uuid,
    rates: &super::rows::MarketerRateWrite<'_>,
) -> Result<(), sqlx::Error> {
    let mut tx = pool.begin().await?;
    sqlx::query(
        "UPDATE marketers
         SET code = $1, customer_discount_pct = $2, commission_pct = $3,
             personal_discount_pct = $4, personal_discount_enabled = $5,
             code_active = $6, code_starts_at = $7, code_ends_at = $8,
             status = 'active', updated_at = now()
         WHERE user_id = $9",
    )
    .bind(rates.code)
    .bind(rates.customer_discount_pct)
    .bind(rates.commission_pct)
    .bind(rates.personal_discount_pct)
    .bind(rates.personal_discount_enabled)
    .bind(rates.code_active)
    .bind(rates.code_starts_at)
    .bind(rates.code_ends_at)
    .bind(id)
    .execute(&mut *tx)
    .await?;
    sqlx::query("UPDATE users SET is_active = TRUE WHERE id = $1")
        .bind(id)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(())
}

pub async fn reject(pool: &DbPool, id: Uuid) -> Result<bool, sqlx::Error> {
    let affected = sqlx::query(
        "UPDATE marketers SET status = 'rejected', updated_at = now() WHERE user_id = $1",
    )
    .bind(id)
    .execute(pool)
    .await?
    .rows_affected();
    Ok(affected > 0)
}

pub async fn set_status(pool: &DbPool, id: Uuid, status: &str) -> Result<bool, sqlx::Error> {
    let affected =
        sqlx::query("UPDATE marketers SET status = $1, updated_at = now() WHERE user_id = $2")
            .bind(status)
            .bind(id)
            .execute(pool)
            .await?
            .rows_affected();
    Ok(affected > 0)
}

pub async fn update_rates(
    pool: &DbPool,
    id: Uuid,
    rates: &super::rows::MarketerRateWrite<'_>,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE marketers
         SET code = $1, customer_discount_pct = $2, commission_pct = $3,
             personal_discount_pct = $4, personal_discount_enabled = $5,
             code_active = $6, code_starts_at = $7, code_ends_at = $8,
             updated_at = now()
         WHERE user_id = $9",
    )
    .bind(rates.code)
    .bind(rates.customer_discount_pct)
    .bind(rates.commission_pct)
    .bind(rates.personal_discount_pct)
    .bind(rates.personal_discount_enabled)
    .bind(rates.code_active)
    .bind(rates.code_starts_at)
    .bind(rates.code_ends_at)
    .bind(id)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn pay_commissions(
    pool: &DbPool,
    id: Uuid,
    orders: &[String],
) -> Result<u64, sqlx::Error> {
    let updated = sqlx::query(
        "UPDATE orders SET commission_status = 'paid', commission_paid_at = now()
         WHERE marketer_id = $1 AND order_no = ANY($2) AND commission_status = 'earned'",
    )
    .bind(id)
    .bind(orders)
    .execute(pool)
    .await?
    .rows_affected();
    Ok(updated)
}
