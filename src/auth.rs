use crate::errors::AppError;
use crate::state::AppState;
use axum::http::{header, HeaderMap};
use chrono::{Duration, Utc};
use serde::Serialize;
use sqlx::FromRow;
use uuid::Uuid;

pub const SESSION_COOKIE: &str = "session";
const SESSION_DAYS: i64 = 7;

#[derive(Debug, Clone, FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UserRow {
    pub id: Uuid,
    pub email: String,
    pub full_name: String,
    pub phone: String,
    pub role: String,
    pub is_active: bool,
    /// retail, half or wholesale. The admin grants wholesale access.
    pub price_tier: String,
}

/// Read the session token from the Cookie header.
pub fn session_token(headers: &HeaderMap) -> Option<String> {
    let raw = headers.get(header::COOKIE)?.to_str().ok()?;
    raw.split(';').find_map(|part| {
        part.trim()
            .strip_prefix(&format!("{SESSION_COOKIE}="))
            .map(|value| value.to_string())
    })
}

/// Create a session row and return its token.
pub async fn create_session(state: &AppState, user_id: Uuid) -> Result<String, AppError> {
    let pool = state.db()?;
    let token = Uuid::new_v4().to_string();
    sqlx::query("INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)")
        .bind(&token)
        .bind(user_id)
        .bind(Utc::now() + Duration::days(SESSION_DAYS))
        .execute(pool)
        .await?;
    Ok(token)
}

/// Drop a session row.
pub async fn delete_session(state: &AppState, token: &str) -> Result<(), AppError> {
    let pool = state.db()?;
    sqlx::query("DELETE FROM sessions WHERE token = $1")
        .bind(token)
        .execute(pool)
        .await?;
    Ok(())
}

/// Resolve the signed-in user, or return 401.
pub async fn current_user(state: &AppState, headers: &HeaderMap) -> Result<UserRow, AppError> {
    let token = session_token(headers).ok_or_else(|| AppError::Unauthorized("Not signed in".into()))?;
    let pool = state.db()?;
    let user = sqlx::query_as::<_, UserRow>(
        "SELECT u.id, u.email, u.full_name, u.phone, u.role, u.is_active, u.price_tier
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token = $1 AND s.expires_at > now() AND u.is_active = TRUE",
    )
    .bind(&token)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::Unauthorized("Session expired".into()))?;
    Ok(user)
}

/// Resolve the signed-in user if there is one. Guests get `None`.
pub async fn optional_user(state: &AppState, headers: &HeaderMap) -> Result<Option<UserRow>, AppError> {
    let Some(token) = session_token(headers) else {
        return Ok(None);
    };
    let pool = state.db()?;
    let user = sqlx::query_as::<_, UserRow>(
        "SELECT u.id, u.email, u.full_name, u.phone, u.role, u.is_active, u.price_tier
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token = $1 AND s.expires_at > now() AND u.is_active = TRUE",
    )
    .bind(&token)
    .fetch_optional(pool)
    .await?;
    Ok(user)
}

/// Resolve the signed-in admin, or return 401/403.
pub async fn current_admin(state: &AppState, headers: &HeaderMap) -> Result<UserRow, AppError> {
    let user = current_user(state, headers).await?;
    if user.role != "admin" {
        return Err(AppError::Forbidden("Admin access required".into()));
    }
    Ok(user)
}

pub fn session_cookie(token: &str) -> String {
    format!(
        "{SESSION_COOKIE}={token}; HttpOnly; SameSite=Lax; Path=/; Max-Age={}",
        SESSION_DAYS * 24 * 60 * 60
    )
}

pub fn clear_cookie() -> String {
    format!("{SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0")
}
