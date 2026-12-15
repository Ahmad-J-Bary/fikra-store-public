//! Marketers: apply, sign in with phone and password, read the code and the
//! commission, and the admin screens that approve them and set their rates.

use crate::auth::{create_session, current_admin, current_user, session_cookie};
use crate::errors::AppError;
use crate::state::AppState;
use crate::v1_auth::{hash_password, verify_password};
use axum::extract::{Path, State};
use axum::http::{header, HeaderMap};
use axum::response::IntoResponse;
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sqlx::FromRow;
use uuid::Uuid;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/apply", post(apply))
        .route("/login", post(login))
        .route("/code/:code", get(code_info))
        .route("/me", get(me))
}

pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_marketers))
        .route("/defaults", get(get_defaults).put(save_defaults))
        .route("/:id/approve", post(approve))
        .route("/:id/reject", post(reject))
        .route("/:id/status", post(set_status))
        .route("/:id/commissions/pay", post(pay_commissions))
        .route("/:id", get(marketer_detail).put(update_marketer))
}

#[derive(Deserialize)]
pub struct ApplyRequest {
    pub full_name: String,
    pub phone: String,
    pub password: String,
    #[serde(default)]
    pub instagram: String,
    #[serde(default)]
    pub whatsapp: String,
    #[serde(default)]
    pub note: String,
}

#[derive(Deserialize)]
pub struct LoginRequest {
    pub phone: String,
    pub password: String,
}

#[derive(Deserialize)]
pub struct RatesRequest {
    pub code: String,
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
}

#[derive(Deserialize)]
pub struct StatusRequest {
    pub status: String,
}

#[derive(Deserialize)]
pub struct DefaultsInput {
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
}

#[derive(Deserialize)]
pub struct PayRequest {
    pub orders: Vec<String>,
}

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

fn digits_only(raw: &str) -> String {
    raw.chars().filter(|c| c.is_ascii_digit()).collect()
}

fn normalize_code(raw: &str) -> String {
    raw.trim().to_uppercase()
}

fn valid_code(raw: &str) -> Result<String, AppError> {
    let code = normalize_code(raw);
    if !(3..=20).contains(&code.len()) {
        return Err(AppError::validation_error("Code must be 3 to 20 characters"));
    }
    if !code
        .chars()
        .all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == '_' || c == '-')
    {
        return Err(AppError::validation_error(
            "Code may use letters, numbers, dash and underscore only",
        ));
    }
    Ok(code)
}

fn valid_pct(value: f64, name: &str) -> Result<f64, AppError> {
    if !value.is_finite() || !(0.0..=100.0).contains(&value) {
        return Err(AppError::validation_error(&format!(
            "{name} must be between 0 and 100"
        )));
    }
    Ok(value)
}

async fn code_is_free(
    pool: &sqlx::PgPool,
    code: &str,
    owner: Uuid,
) -> Result<(), AppError> {
    let taken: Option<Uuid> = sqlx::query_scalar(
        "SELECT user_id FROM marketers WHERE upper(code) = $1 AND user_id <> $2",
    )
    .bind(code)
    .bind(owner)
    .fetch_optional(pool)
    .await?;
    if taken.is_some() {
        return Err(AppError::validation_error(
            "This code is already used by another marketer",
        ));
    }
    Ok(())
}

async fn load_me(state: &AppState, id: Uuid) -> Result<MarketerMe, AppError> {
    let pool = state.db()?;
    let row = sqlx::query_as::<_, MeRow>(
        "SELECT u.id, u.full_name, u.phone, m.code, m.status, m.customer_discount_pct, m.commission_pct, m.created_at
         FROM marketers m JOIN users u ON u.id = m.user_id
         WHERE m.user_id = $1",
    )
    .bind(id)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::Forbidden("Marketer account required".into()))?;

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
    stats.orders_total_usd = crate::v1_orders::round2(stats.orders_total_usd);
    stats.pending_usd = crate::v1_orders::round2(stats.pending_usd);
    stats.earned_usd = crate::v1_orders::round2(stats.earned_usd);
    stats.paid_usd = crate::v1_orders::round2(stats.paid_usd);

    Ok(MarketerMe {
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
    })
}

async fn apply(
    State(state): State<AppState>,
    Json(body): Json<ApplyRequest>,
) -> Result<impl IntoResponse, AppError> {
    let full_name = body.full_name.trim();
    if full_name.is_empty() {
        return Err(AppError::validation_error("Full name is required"));
    }
    let digits = digits_only(&body.phone);
    if !(8..=15).contains(&digits.len()) {
        return Err(AppError::validation_error("Phone number is not valid"));
    }
    if body.password.len() < 8 {
        return Err(AppError::validation_error(
            "Password must be at least 8 characters",
        ));
    }

    let pool = state.db()?;
    let email = format!("{digits}@marketer.fikra.local");
    let taken: Option<Uuid> = sqlx::query_scalar(
        "SELECT id FROM users
         WHERE email = $1
            OR (role = 'marketer' AND regexp_replace(phone, '[^0-9]', '', 'g') = $2)
         LIMIT 1",
    )
    .bind(&email)
    .bind(&digits)
    .fetch_optional(pool)
    .await?;
    if taken.is_some() {
        return Err(AppError::validation_error(
            "A marketer account already exists for this phone number",
        ));
    }

    let defaults: Option<(f64, f64)> = sqlx::query_as(
        "SELECT customer_discount_pct, commission_pct FROM marketer_defaults WHERE id = TRUE",
    )
    .fetch_optional(pool)
    .await?;
    let (discount_pct, commission_pct) = defaults.unwrap_or((5.0, 5.0));
    let hash = hash_password(&body.password)?;
    let id = Uuid::new_v4();

    let mut tx = pool.begin().await?;
    sqlx::query(
        "INSERT INTO users (id, email, password_hash, full_name, phone, role)
         VALUES ($1,$2,$3,$4,$5,'marketer')",
    )
    .bind(id)
    .bind(&email)
    .bind(&hash)
    .bind(full_name)
    .bind(body.phone.trim())
    .execute(&mut *tx)
    .await?;
    sqlx::query(
        "INSERT INTO marketers (user_id, status, customer_discount_pct, commission_pct, instagram, whatsapp, note)
         VALUES ($1, 'pending', $2, $3, $4, $5, $6)",
    )
    .bind(id)
    .bind(discount_pct)
    .bind(commission_pct)
    .bind(body.instagram.trim())
    .bind(body.whatsapp.trim())
    .bind(body.note.trim())
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;

    let token = create_session(&state, id).await?;
    let me = load_me(&state, id).await?;
    Ok(([(header::SET_COOKIE, session_cookie(&token))], Json(me)))
}

async fn login(
    State(state): State<AppState>,
    Json(body): Json<LoginRequest>,
) -> Result<impl IntoResponse, AppError> {
    let digits = digits_only(&body.phone);
    if digits.is_empty() || body.password.is_empty() {
        return Err(AppError::Unauthorized("Wrong phone or password".into()));
    }
    let pool = state.db()?;
    let row: Option<(Uuid, String)> = sqlx::query_as(
        "SELECT id, password_hash FROM users
         WHERE role = 'marketer' AND is_active = TRUE
           AND regexp_replace(phone, '[^0-9]', '', 'g') = $1
         ORDER BY created_at DESC LIMIT 1",
    )
    .bind(&digits)
    .fetch_optional(pool)
    .await?;
    let (id, hash) = row.ok_or_else(|| AppError::Unauthorized("Wrong phone or password".into()))?;
    if !verify_password(&body.password, &hash) {
        return Err(AppError::Unauthorized("Wrong phone or password".into()));
    }
    let token = create_session(&state, id).await?;
    let me = load_me(&state, id).await?;
    Ok(([(header::SET_COOKIE, session_cookie(&token))], Json(me)))
}

async fn me(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<MarketerMe>, AppError> {
    let user = current_user(&state, &headers).await?;
    if user.role != "marketer" {
        return Err(AppError::Forbidden("Marketer account required".into()));
    }
    Ok(Json(load_me(&state, user.id).await?))
}

async fn code_info(
    State(state): State<AppState>,
    Path(code): Path<String>,
) -> Result<Json<CodeInfo>, AppError> {
    let code = normalize_code(&code);
    let pool = state.db()?;
    let row: Option<(String, f64)> = sqlx::query_as(
        "SELECT upper(m.code), m.customer_discount_pct
         FROM marketers m JOIN users u ON u.id = m.user_id
         WHERE upper(m.code) = $1 AND m.status = 'active' AND u.is_active = TRUE
           AND m.customer_discount_pct > 0",
    )
    .bind(&code)
    .fetch_optional(pool)
    .await?;
    let (code, customer_discount_pct) =
        row.ok_or_else(|| AppError::coupon("Invalid discount code"))?;
    Ok(Json(CodeInfo {
        code,
        customer_discount_pct,
    }))
}

async fn list_marketers(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<MarketerAdminRow>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = sqlx::query_as::<_, MarketerAdminRow>(
        "SELECT u.id, u.full_name, u.phone, m.code, m.status,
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
         ) s ON TRUE
         ORDER BY CASE m.status WHEN 'pending' THEN 0 WHEN 'active' THEN 1 ELSE 2 END, m.created_at DESC",
    )
    .fetch_all(pool)
    .await?;
    Ok(Json(rows))
}

async fn marketer_detail(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<MarketerAdminDetail>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    let pool = state.db()?;
    let row = sqlx::query_as::<_, MarketerAdminRow>(
        "SELECT u.id, u.full_name, u.phone, m.code, m.status,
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
         ) s ON TRUE
         WHERE m.user_id = $1",
    )
    .bind(id)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::not_found("Marketer not found"))?;

    let orders = sqlx::query_as::<_, AdminOrderRow>(
        "SELECT order_no, created_at, status, customer_name, total_usd, coupon_discount_usd,
                commission_usd, commission_status, commission_paid_at
         FROM orders WHERE marketer_id = $1 ORDER BY created_at DESC",
    )
    .bind(id)
    .fetch_all(pool)
    .await?;

    Ok(Json(MarketerAdminDetail {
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

async fn get_defaults(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<DefaultsDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let row = sqlx::query_as::<_, DefaultsDto>(
        "SELECT customer_discount_pct, commission_pct FROM marketer_defaults WHERE id = TRUE",
    )
    .fetch_optional(pool)
    .await?;
    Ok(Json(row.unwrap_or(DefaultsDto {
        customer_discount_pct: 5.0,
        commission_pct: 5.0,
    })))
}

async fn save_defaults(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<DefaultsInput>,
) -> Result<Json<DefaultsDto>, AppError> {
    current_admin(&state, &headers).await?;
    let discount = valid_pct(body.customer_discount_pct, "Customer discount")?;
    let commission = valid_pct(body.commission_pct, "Commission")?;
    let pool = state.db()?;
    let row = sqlx::query_as::<_, DefaultsDto>(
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
    .await?;
    Ok(Json(row))
}

fn parse_id(raw: &str) -> Result<Uuid, AppError> {
    Uuid::parse_str(raw).map_err(|_| AppError::not_found("Marketer not found"))
}

async fn ensure_marketer(pool: &sqlx::PgPool, id: Uuid) -> Result<(), AppError> {
    let exists: Option<Uuid> =
        sqlx::query_scalar("SELECT user_id FROM marketers WHERE user_id = $1")
            .bind(id)
            .fetch_optional(pool)
            .await?;
    if exists.is_none() {
        return Err(AppError::not_found("Marketer not found"));
    }
    Ok(())
}

async fn approve(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<RatesRequest>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    let code = valid_code(&body.code)?;
    let discount = valid_pct(body.customer_discount_pct, "Customer discount")?;
    if discount <= 0.0 {
        return Err(AppError::validation_error(
            "Customer discount must be more than 0",
        ));
    }
    let commission = valid_pct(body.commission_pct, "Commission")?;
    let pool = state.db()?;
    ensure_marketer(pool, id).await?;
    code_is_free(pool, &code, id).await?;
    sqlx::query(
        "UPDATE marketers
         SET code = $1, customer_discount_pct = $2, commission_pct = $3,
             status = 'active', updated_at = now()
         WHERE user_id = $4",
    )
    .bind(&code)
    .bind(discount)
    .bind(commission)
    .bind(id)
    .execute(pool)
    .await?;
    sqlx::query("UPDATE users SET is_active = TRUE WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(Json(json!({ "success": true })))
}

async fn reject(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    let pool = state.db()?;
    let affected = sqlx::query(
        "UPDATE marketers SET status = 'rejected', updated_at = now() WHERE user_id = $1",
    )
    .bind(id)
    .execute(pool)
    .await?
    .rows_affected();
    if affected == 0 {
        return Err(AppError::not_found("Marketer not found"));
    }
    Ok(Json(json!({ "success": true })))
}

async fn set_status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<StatusRequest>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    if body.status != "active" && body.status != "suspended" {
        return Err(AppError::validation_error("Unknown marketer status"));
    }
    let id = parse_id(&id)?;
    let pool = state.db()?;
    let affected = sqlx::query(
        "UPDATE marketers SET status = $1, updated_at = now() WHERE user_id = $2",
    )
    .bind(&body.status)
    .bind(id)
    .execute(pool)
    .await?
    .rows_affected();
    if affected == 0 {
        return Err(AppError::not_found("Marketer not found"));
    }
    Ok(Json(json!({ "success": true })))
}

async fn update_marketer(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<RatesRequest>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    let code = valid_code(&body.code)?;
    let discount = valid_pct(body.customer_discount_pct, "Customer discount")?;
    if discount <= 0.0 {
        return Err(AppError::validation_error(
            "Customer discount must be more than 0",
        ));
    }
    let commission = valid_pct(body.commission_pct, "Commission")?;
    let pool = state.db()?;
    ensure_marketer(pool, id).await?;
    code_is_free(pool, &code, id).await?;
    sqlx::query(
        "UPDATE marketers
         SET code = $1, customer_discount_pct = $2, commission_pct = $3, updated_at = now()
         WHERE user_id = $4",
    )
    .bind(&code)
    .bind(discount)
    .bind(commission)
    .bind(id)
    .execute(pool)
    .await?;
    Ok(Json(json!({ "success": true })))
}

async fn pay_commissions(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<PayRequest>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    if body.orders.is_empty() {
        return Err(AppError::validation_error("No orders selected"));
    }
    let pool = state.db()?;
    ensure_marketer(pool, id).await?;
    let updated = sqlx::query(
        "UPDATE orders SET commission_status = 'paid', commission_paid_at = now()
         WHERE marketer_id = $1 AND order_no = ANY($2) AND commission_status = 'earned'",
    )
    .bind(id)
    .bind(&body.orders)
    .execute(pool)
    .await?
    .rows_affected();
    Ok(Json(json!({ "success": true, "updated": updated })))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_and_checks_codes() {
        assert_eq!(normalize_code(" sara10 "), "SARA10");
        assert_eq!(valid_code(" sara-10 ").unwrap(), "SARA-10");
        assert!(valid_code("ab").is_err());
        assert!(valid_code("bad code").is_err());
    }

    #[test]
    fn checks_percentage_bounds() {
        assert!(valid_pct(0.0, "x").is_ok());
        assert!(valid_pct(100.0, "x").is_ok());
        assert!(valid_pct(-1.0, "x").is_err());
        assert!(valid_pct(100.1, "x").is_err());
    }
}
