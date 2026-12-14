use crate::auth::{current_admin, current_user, UserRow};
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::{Path, Query, State};
use axum::http::HeaderMap;
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct UpdateProfileRequest {
    pub full_name: Option<String>,
    pub phone: Option<String>,
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/profile", get(profile))
        .route("/profile", post(update_profile))
        .route("/tier", get(tier_by_phone))
}

/// Admin screens that list customers and set their wholesale price tier.
pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_customers))
        .route("/:id/tier", post(set_tier))
        .route("/tiers", get(list_tiers))
        .route("/tiers", post(set_phone_tier))
}

#[derive(FromRow, Serialize, Deserialize)]
pub struct PhoneTier {
    pub phone: String,
    pub tier: String,
}

/// Every phone the admin gave a type. The customer screens show these.
async fn list_tiers(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<PhoneTier>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = sqlx::query_as::<_, PhoneTier>("SELECT phone, tier FROM customer_tiers ORDER BY phone")
        .fetch_all(pool)
        .await?;
    Ok(Json(rows))
}

/// Set the customer type for one phone number. Orders carry no account, so the
/// phone is the key the storefront reads after the customer signs in.
async fn set_phone_tier(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<PhoneTier>,
) -> Result<Json<PhoneTier>, AppError> {
    current_admin(&state, &headers).await?;
    const ALLOWED: [&str; 3] = ["retail", "half", "wholesale"];
    if !ALLOWED.contains(&body.tier.as_str()) {
        return Err(AppError::validation_error("Unknown price tier"));
    }
    let phone = body.phone.trim();
    if phone.is_empty() {
        return Err(AppError::validation_error("Phone is required"));
    }
    let pool = state.db()?;
    sqlx::query(
        "INSERT INTO customer_tiers (phone, tier, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (phone) DO UPDATE SET tier = EXCLUDED.tier, updated_at = now()",
    )
    .bind(phone)
    .bind(&body.tier)
    .execute(pool)
    .await?;
    // Keep a registered account in step with the phone number.
    sqlx::query(
        "UPDATE users SET price_tier = $1
         WHERE regexp_replace(phone, '[^0-9]', '', 'g') = regexp_replace($2, '[^0-9]', '', 'g')",
    )
    .bind(&body.tier)
    .bind(phone)
    .execute(pool)
    .await?;
    Ok(Json(PhoneTier { phone: phone.to_string(), tier: body.tier }))
}

#[derive(FromRow)]
struct CustomerRow {
    id: Uuid,
    email: String,
    full_name: String,
    phone: String,
    role: String,
    price_tier: String,
    is_active: bool,
    created_at: DateTime<Utc>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomerDto {
    pub id: String,
    pub email: String,
    pub full_name: String,
    pub phone: String,
    pub role: String,
    pub price_tier: String,
    pub is_active: bool,
    pub created_at: String,
}

impl From<CustomerRow> for CustomerDto {
    fn from(row: CustomerRow) -> Self {
        Self {
            id: row.id.to_string(),
            email: row.email,
            full_name: row.full_name,
            phone: row.phone,
            role: row.role,
            price_tier: row.price_tier,
            is_active: row.is_active,
            created_at: row.created_at.to_rfc3339(),
        }
    }
}

#[derive(Deserialize)]
pub struct TierRequest {
    pub tier: String,
}

#[derive(Deserialize)]
pub struct PhoneQuery {
    pub phone: String,
}

#[derive(Serialize)]
pub struct TierResponse {
    pub tier: String,
}

/// The price tier the admin gave this phone number. Guests get retail.
/// The storefront needs it to show the right products after the customer signs in.
async fn tier_by_phone(
    State(state): State<AppState>,
    Query(query): Query<PhoneQuery>,
) -> Result<Json<TierResponse>, AppError> {
    Ok(Json(TierResponse { tier: tier_for_phone(&state, &query.phone).await? }))
}

/// Customer type for one phone number. An unknown phone gets retail.
pub async fn tier_for_phone(state: &AppState, phone: &str) -> Result<String, AppError> {
    let pool = state.db()?;
    let phone = phone.trim();
    if phone.is_empty() {
        return Ok("retail".to_string());
    }
    // Spaces, dashes and the plus sign do not change the number, so compare the digits only.
    const SAME_PHONE: &str = "regexp_replace(phone, '[^0-9]', '', 'g') = regexp_replace($1, '[^0-9]', '', 'g')";
    let row: Option<(String,)> = sqlx::query_as(&format!(
        "SELECT tier FROM customer_tiers WHERE {SAME_PHONE} ORDER BY updated_at DESC LIMIT 1"
    ))
    .bind(phone)
    .fetch_optional(pool)
    .await?;
    let tier = match row {
        Some((tier,)) => Some(tier),
        None => {
            sqlx::query_as::<_, (String,)>(&format!(
                "SELECT price_tier FROM users
                 WHERE {SAME_PHONE} AND role = 'customer' AND is_active = TRUE
                 ORDER BY created_at DESC LIMIT 1"
            ))
            .bind(phone)
            .fetch_optional(pool)
            .await?
            .map(|(tier,)| tier)
        }
    };
    Ok(tier.unwrap_or_else(|| "retail".to_string()))
}

async fn list_customers(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<CustomerDto>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = sqlx::query_as::<_, CustomerRow>(
        "SELECT id, email, full_name, phone, role, price_tier, is_active, created_at
         FROM users WHERE role = 'customer' ORDER BY created_at DESC",
    )
    .fetch_all(pool)
    .await?;
    Ok(Json(rows.into_iter().map(CustomerDto::from).collect()))
}

async fn set_tier(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<TierRequest>,
) -> Result<Json<CustomerDto>, AppError> {
    current_admin(&state, &headers).await?;
    const ALLOWED: [&str; 3] = ["retail", "half", "wholesale"];
    if !ALLOWED.contains(&body.tier.as_str()) {
        return Err(AppError::validation_error("Unknown price tier"));
    }
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("Customer not found"))?;
    let pool = state.db()?;
    sqlx::query("UPDATE users SET price_tier = $1 WHERE id = $2")
        .bind(&body.tier)
        .bind(id)
        .execute(pool)
        .await?;
    let row = sqlx::query_as::<_, CustomerRow>(
        "SELECT id, email, full_name, phone, role, price_tier, is_active, created_at
         FROM users WHERE id = $1 LIMIT 1",
    )
    .bind(id)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::not_found("Customer not found"))?;
    Ok(Json(CustomerDto::from(row)))
}

async fn profile(State(state): State<AppState>, headers: HeaderMap) -> Result<Json<UserRow>, AppError> {
    Ok(Json(current_user(&state, &headers).await?))
}

async fn update_profile(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<UpdateProfileRequest>,
) -> Result<Json<UserRow>, AppError> {
    let user = current_user(&state, &headers).await?;
    let pool = state.db()?;
    sqlx::query("UPDATE users SET full_name = COALESCE($1, full_name), phone = COALESCE($2, phone) WHERE id = $3")
        .bind(body.full_name)
        .bind(body.phone)
        .bind(user.id)
        .execute(pool)
        .await?;
    Ok(Json(current_user(&state, &headers).await?))
}
