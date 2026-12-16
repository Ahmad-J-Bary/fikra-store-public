use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CodeInfo {
    pub code: String,
    pub customer_discount_pct: f64,
}

#[derive(Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct MarketerStats {
    pub orders_count: i64,
    pub orders_total_usd: f64,
    pub pending_usd: f64,
    pub earned_usd: f64,
    pub paid_usd: f64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketerOrder {
    pub no: String,
    pub created_at: String,
    pub status: String,
    pub total_usd: f64,
    pub coupon_discount_usd: f64,
    pub commission_usd: f64,
    pub commission_status: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketerMe {
    pub id: String,
    pub full_name: String,
    pub phone: String,
    pub code: String,
    pub status: String,
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
    pub created_at: String,
    pub stats: MarketerStats,
    pub orders: Vec<MarketerOrder>,
}

#[derive(FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketerAdminRow {
    pub id: Uuid,
    pub full_name: String,
    pub phone: String,
    pub code: String,
    pub status: String,
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
    pub instagram: String,
    pub whatsapp: String,
    pub note: String,
    pub created_at: DateTime<Utc>,
    pub orders_count: i64,
    pub orders_total_usd: f64,
    pub pending_usd: f64,
    pub earned_usd: f64,
    pub paid_usd: f64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketerAdminOrder {
    pub no: String,
    pub created_at: String,
    pub status: String,
    pub customer_name: String,
    pub total_usd: f64,
    pub coupon_discount_usd: f64,
    pub commission_usd: f64,
    pub commission_status: String,
    pub commission_paid_at: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketerAdminDetail {
    #[serde(flatten)]
    pub marketer: MarketerAdminRow,
    pub orders: Vec<MarketerAdminOrder>,
}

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

#[derive(FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DefaultsDto {
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
}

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

pub struct NewMarketer<'a> {
    pub id: Uuid,
    pub email: &'a str,
    pub password_hash: &'a str,
    pub full_name: &'a str,
    pub phone: &'a str,
    pub instagram: &'a str,
    pub whatsapp: &'a str,
    pub note: &'a str,
}

pub async fn account_taken(pool: &DbPool, email: &str, digits: &str) -> Result<bool, sqlx::Error> {
    let taken: Option<Uuid> = sqlx::query_scalar(
        "SELECT id FROM users
         WHERE email = $1
            OR (role = 'marketer' AND regexp_replace(phone, '[^0-9]', '', 'g') = $2)
         LIMIT 1",
    )
    .bind(email)
    .bind(digits)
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

pub async fn insert_marketer(pool: &DbPool, body: &NewMarketer<'_>, discount_pct: f64, commission_pct: f64) -> Result<(), sqlx::Error> {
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

pub async fn find_marketer_login(pool: &DbPool, digits: &str) -> Result<Option<(Uuid, String)>, sqlx::Error> {
    sqlx::query_as(
        "SELECT id, password_hash FROM users
         WHERE role = 'marketer' AND is_active = TRUE
           AND regexp_replace(phone, '[^0-9]', '', 'g') = $1
         ORDER BY created_at DESC LIMIT 1",
    )
    .bind(digits)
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
    Ok(row.map(|(code, customer_discount_pct)| CodeInfo { code, customer_discount_pct }))
}

const ADMIN_SELECT: &str = "SELECT u.id, u.full_name, u.phone, m.code, m.status,
        m.customer_discount_pct, m.commission_pct, m.instagram, m.whatsapp, m.note, m.created_at,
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

pub async fn list_marketers(pool: &DbPool) -> Result<Vec<MarketerAdminRow>, sqlx::Error> {
    sqlx::query_as::<_, MarketerAdminRow>(&format!(
        "{ADMIN_SELECT}
         ORDER BY CASE m.status WHEN 'pending' THEN 0 WHEN 'active' THEN 1 ELSE 2 END, m.created_at DESC"
    ))
    .fetch_all(pool)
    .await
}

pub async fn marketer_detail(pool: &DbPool, id: Uuid) -> Result<Option<MarketerAdminDetail>, sqlx::Error> {
    let Some(row) = sqlx::query_as::<_, MarketerAdminRow>(&format!("{ADMIN_SELECT} WHERE m.user_id = $1"))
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
        marketer: row,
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

pub async fn save_defaults(pool: &DbPool, discount: f64, commission: f64) -> Result<DefaultsDto, sqlx::Error> {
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
    code: &str,
    discount: f64,
    commission: f64,
) -> Result<(), sqlx::Error> {
    let mut tx = pool.begin().await?;
    sqlx::query(
        "UPDATE marketers
         SET code = $1, customer_discount_pct = $2, commission_pct = $3,
             status = 'active', updated_at = now()
         WHERE user_id = $4",
    )
    .bind(code)
    .bind(discount)
    .bind(commission)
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
    let affected = sqlx::query(
        "UPDATE marketers SET status = $1, updated_at = now() WHERE user_id = $2",
    )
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
    code: &str,
    discount: f64,
    commission: f64,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE marketers
         SET code = $1, customer_discount_pct = $2, commission_pct = $3, updated_at = now()
         WHERE user_id = $4",
    )
    .bind(code)
    .bind(discount)
    .bind(commission)
    .bind(id)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn pay_commissions(pool: &DbPool, id: Uuid, orders: &[String]) -> Result<u64, sqlx::Error> {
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

