//! Session helpers and Axum extractors for signed-in users and admins.

use crate::application::records::UserRow;
use crate::domain::identity::{
    ADMIN_SESSION_COOKIE, ClientMode, SESSION_COOKIE, SESSION_REMEMBER_DAYS, SESSION_SHORT_DAYS,
};
use crate::errors::AppError;
use crate::state::AppState;
use async_trait::async_trait;
use axum::extract::FromRequestParts;
use axum::http::request::Parts;
use axum::http::{HeaderMap, header};
use chrono::Duration;
use uuid::Uuid;

/// Read a Bearer token from Authorization, then fall back to the store session cookie.
pub fn session_token(headers: &HeaderMap) -> Option<String> {
    bearer_token(headers).or_else(|| cookie_token(headers))
}

/// Admin routes read Bearer first, then the admin cookie. The store cookie is ignored.
pub fn admin_session_token(headers: &HeaderMap) -> Option<String> {
    bearer_token(headers).or_else(|| cookie_named(headers, ADMIN_SESSION_COOKIE))
}

pub fn bearer_token(headers: &HeaderMap) -> Option<String> {
    let raw = headers.get(header::AUTHORIZATION)?.to_str().ok()?;
    raw.strip_prefix("Bearer ")
        .or_else(|| raw.strip_prefix("bearer "))
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_string)
}

pub fn cookie_token(headers: &HeaderMap) -> Option<String> {
    cookie_named(headers, SESSION_COOKIE)
}

pub fn admin_cookie_token(headers: &HeaderMap) -> Option<String> {
    cookie_named(headers, ADMIN_SESSION_COOKIE)
}

fn cookie_named(headers: &HeaderMap, name: &str) -> Option<String> {
    let raw = headers.get(header::COOKIE)?.to_str().ok()?;
    let prefix = format!("{name}=");
    raw.split(';').find_map(|part| {
        part.trim()
            .strip_prefix(&prefix)
            .map(|value| value.to_string())
    })
}

pub fn issue_session_token() -> String {
    Uuid::new_v4().to_string()
}

pub fn parse_client_mode(raw: Option<&str>) -> Result<ClientMode, AppError> {
    ClientMode::parse(raw).map_err(AppError::from)
}

/// Create a session row and return the raw token for the cookie or the app.
pub async fn create_session(
    state: &AppState,
    user_id: Uuid,
    remember: bool,
) -> Result<String, AppError> {
    let token = issue_session_token();
    let days = if remember {
        SESSION_REMEMBER_DAYS
    } else {
        SESSION_SHORT_DAYS
    };
    state
        .store
        .insert_session(
            &state.tokens.hash_token(&token),
            user_id,
            state.clock.now() + Duration::days(days),
        )
        .await?;
    Ok(token)
}

/// Drop a session row.
pub async fn delete_session(state: &AppState, token: &str) -> Result<(), AppError> {
    state
        .store
        .remove_session(&state.tokens.hash_token(token))
        .await
}

/// Resolve the signed-in user, or return 401.
pub async fn current_user(state: &AppState, headers: &HeaderMap) -> Result<UserRow, AppError> {
    let token =
        session_token(headers).ok_or_else(|| AppError::Unauthorized("Not signed in".into()))?;
    state
        .store
        .session_user(&state.tokens.hash_token(&token))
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
    state
        .store
        .session_user(&state.tokens.hash_token(&token))
        .await
}

/// Resolve the signed-in admin, or return 401/403.
pub async fn current_admin(state: &AppState, headers: &HeaderMap) -> Result<UserRow, AppError> {
    let token = admin_session_token(headers)
        .ok_or_else(|| AppError::Unauthorized("Not signed in".into()))?;
    let user = state
        .store
        .session_user(&state.tokens.hash_token(&token))
        .await?
        .ok_or_else(|| AppError::Unauthorized("Session expired".into()))?;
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
    named_cookie(state, SESSION_COOKIE, token, remember)
}

pub fn admin_session_cookie(state: &AppState, token: &str, remember: bool) -> String {
    named_cookie(state, ADMIN_SESSION_COOKIE, token, remember)
}

fn named_cookie(state: &AppState, name: &str, token: &str, remember: bool) -> String {
    if remember {
        format!(
            "{name}={token}; HttpOnly; SameSite=Lax; Path=/; Max-Age={}{}",
            SESSION_REMEMBER_DAYS * 24 * 60 * 60,
            cookie_suffix(state)
        )
    } else {
        format!(
            "{name}={token}; HttpOnly; SameSite=Lax; Path=/{}",
            cookie_suffix(state)
        )
    }
}

pub fn clear_cookie(state: &AppState) -> String {
    clear_named_cookie(state, SESSION_COOKIE)
}

pub fn clear_admin_cookie(state: &AppState) -> String {
    clear_named_cookie(state, ADMIN_SESSION_COOKIE)
}

fn clear_named_cookie(state: &AppState, name: &str) -> String {
    format!(
        "{name}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0{}",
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

/// Extractor: a signed-in customer, or an active marketer shopping with the same account.
pub struct ShopperSession(pub UserRow);

#[async_trait]
impl FromRequestParts<AppState> for ShopperSession {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let user = current_user(state, &parts.headers).await?;
        if user.role == "customer" {
            return Ok(ShopperSession(user));
        }
        if user.role == "marketer" {
            let shop = state
                .store
                .load_marketer_shop(user.id)
                .await?
                .ok_or_else(|| AppError::Forbidden("Active marketer account required".into()))?;
            if shop.status == "active" {
                return Ok(ShopperSession(user));
            }
            return Err(AppError::Forbidden(
                "Active marketer account required".into(),
            ));
        }
        Err(AppError::Forbidden("Customer session required".into()))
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
