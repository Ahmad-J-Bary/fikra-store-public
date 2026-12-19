//! Session helpers and Axum extractors for signed-in users and admins.

use crate::domain::identity::{SESSION_COOKIE, SESSION_REMEMBER_DAYS, SESSION_SHORT_DAYS};
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::identity::UserRow;
use crate::infrastructure::security::hash_token;
use crate::state::AppState;
use async_trait::async_trait;
use axum::extract::FromRequestParts;
use axum::http::request::Parts;
use axum::http::{HeaderMap, header};
use chrono::{Duration, Utc};
use uuid::Uuid;

/// Read the session token from the Cookie header.
pub fn session_token(headers: &HeaderMap) -> Option<String> {
    let raw = headers.get(header::COOKIE)?.to_str().ok()?;
    raw.split(';').find_map(|part| {
        part.trim()
            .strip_prefix(&format!("{SESSION_COOKIE}="))
            .map(|value| value.to_string())
    })
}

pub fn issue_session_token() -> String {
    Uuid::new_v4().to_string()
}

/// Create a session row and return the raw token for the cookie.
pub async fn create_session(
    state: &AppState,
    user_id: Uuid,
    remember: bool,
) -> Result<String, AppError> {
    let pool = state.db()?;
    let token = issue_session_token();
    let days = if remember {
        SESSION_REMEMBER_DAYS
    } else {
        SESSION_SHORT_DAYS
    };
    db::identity::insert_session(
        pool,
        &hash_token(&token),
        user_id,
        Utc::now() + Duration::days(days),
    )
    .await?;
    Ok(token)
}

/// Drop a session row.
pub async fn delete_session(state: &AppState, token: &str) -> Result<(), AppError> {
    let pool = state.db()?;
    db::identity::remove_session(pool, &hash_token(token)).await?;
    Ok(())
}

/// Resolve the signed-in user, or return 401.
pub async fn current_user(state: &AppState, headers: &HeaderMap) -> Result<UserRow, AppError> {
    let token =
        session_token(headers).ok_or_else(|| AppError::Unauthorized("Not signed in".into()))?;
    let pool = state.db()?;
    db::identity::session_user(pool, &hash_token(&token))
        .await?
        .ok_or_else(|| AppError::Unauthorized("Session expired".into()))
}

/// Resolve the signed-in user if there is one. Guests get `None`.
pub async fn optional_user(
    state: &AppState,
    headers: &HeaderMap,
) -> Result<Option<UserRow>, AppError> {
    let Some(token) = session_token(headers) else {
        return Ok(None);
    };
    let pool = state.db()?;
    Ok(db::identity::session_user(pool, &hash_token(&token)).await?)
}

/// Resolve the signed-in admin, or return 401/403.
pub async fn current_admin(state: &AppState, headers: &HeaderMap) -> Result<UserRow, AppError> {
    let user = current_user(state, headers).await?;
    if user.role != "admin" {
        return Err(AppError::Forbidden("Admin access required".into()));
    }
    Ok(user)
}

fn cookie_suffix(state: &AppState) -> &'static str {
    if state.config.cookie_secure {
        "; Secure"
    } else {
        ""
    }
}

pub fn session_cookie(state: &AppState, token: &str, remember: bool) -> String {
    if remember {
        format!(
            "{SESSION_COOKIE}={token}; HttpOnly; SameSite=Lax; Path=/; Max-Age={}{}",
            SESSION_REMEMBER_DAYS * 24 * 60 * 60,
            cookie_suffix(state)
        )
    } else {
        format!(
            "{SESSION_COOKIE}={token}; HttpOnly; SameSite=Lax; Path=/{}",
            cookie_suffix(state)
        )
    }
}

pub fn clear_cookie(state: &AppState) -> String {
    format!(
        "{SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0{}",
        cookie_suffix(state)
    )
}

/// Extractor: requires a signed-in admin.
pub struct AdminSession(pub UserRow);

#[async_trait]
impl FromRequestParts<AppState> for AdminSession {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        Ok(AdminSession(current_admin(state, &parts.headers).await?))
    }
}

/// Extractor: requires a signed-in customer.
pub struct CustomerSession(pub UserRow);

#[async_trait]
impl FromRequestParts<AppState> for CustomerSession {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let user = current_user(state, &parts.headers).await?;
        if user.role != "customer" {
            return Err(AppError::Forbidden("Customer session required".into()));
        }
        Ok(CustomerSession(user))
    }
}
