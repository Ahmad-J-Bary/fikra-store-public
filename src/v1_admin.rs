use crate::auth::current_admin;
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::State;
use axum::http::HeaderMap;
use axum::routing::get;
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;

#[derive(FromRow)]
struct UserListRow {
    id: uuid::Uuid,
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
pub struct AdminUserResponse {
    pub id: String,
    pub email: String,
    pub full_name: String,
    pub phone: String,
    pub role: String,
    pub price_tier: String,
    pub is_active: bool,
    pub created_at: String,
}

pub fn router() -> Router<AppState> {
    Router::new().route("/users", get(list_users))
}

async fn list_users(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<AdminUserResponse>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = sqlx::query_as::<_, UserListRow>(
        "SELECT id, email, full_name, phone, role, price_tier, is_active, created_at FROM users ORDER BY created_at DESC",
    )
    .fetch_all(pool)
    .await?;

    Ok(Json(
        rows.into_iter()
            .map(|row| AdminUserResponse {
                id: row.id.to_string(),
                email: row.email,
                full_name: row.full_name,
                phone: row.phone,
                role: row.role,
                price_tier: row.price_tier,
                is_active: row.is_active,
                created_at: row.created_at.to_rfc3339(),
            })
            .collect(),
    ))
}
