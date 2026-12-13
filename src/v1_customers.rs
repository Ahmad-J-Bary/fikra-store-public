use crate::auth::{current_admin, current_user, UserRow};
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::{Path, State};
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
}

/// Admin screens that list customers and set their wholesale price tier.
pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_customers))
        .route("/:id/tier", post(set_tier))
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
