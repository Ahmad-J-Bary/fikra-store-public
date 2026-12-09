use crate::auth::{current_user, UserRow};
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::State;
use axum::http::HeaderMap;
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::Deserialize;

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
