//! Sign in, registration, sessions, and password reset.

use crate::adapters::http::auth::{
    admin_session_token, clear_admin_cookie, clear_cookie, create_session, current_admin,
    current_user, delete_session, parse_client_mode, session_cookie, session_token,
};
use crate::application::identity as identity_use_cases;
use crate::application::records::UserRow;
use crate::domain::identity::ClientMode;
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::{ConnectInfo, State};
use axum::http::{HeaderMap, header};
use axum::response::IntoResponse;
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use std::net::SocketAddr;
use std::time::Duration;

#[derive(Deserialize)]
pub struct RegisterRequest {
    pub email: String,
    pub password: String,
    pub full_name: String,
    pub phone: String,
    /// Missing means remember, same as login.
    pub remember: Option<bool>,
    /// `cookie` (default) or `token`. Token mode is for a future desktop or mobile app.
    pub client_mode: Option<String>,
}

#[derive(Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
    /// Missing means remember, so admin login keeps a persistent cookie.
    pub remember: Option<bool>,
    /// `cookie` (default) or `token`. Token mode is for a future desktop or mobile app.
    pub client_mode: Option<String>,
}

#[derive(Deserialize)]
pub struct ForgotPasswordRequest {
    pub email: String,
}

#[derive(Deserialize)]
pub struct ResetPasswordRequest {
    pub token: String,
    pub password: String,
}

#[derive(Deserialize)]
pub struct ChangePasswordRequest {
    pub current_password: String,
    pub new_password: String,
}

#[derive(Serialize)]
pub struct AuthResponse {
    pub success: bool,
    pub user: UserRow,
    /// Present only when `client_mode` is `token`. The current web client ignores this field.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub token: Option<String>,
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/register", post(register))
        .route("/login", post(login))
        .route("/logout", post(logout))
        .route("/me", get(me))
        .route("/admin/me", get(admin_me))
        .route("/admin/logout", post(admin_logout))
        .route("/password/forgot", post(forgot_password))
        .route("/password/reset", post(reset_password))
        .route("/password/change", post(change_password))
        .route("/admin/password/change", post(admin_change_password))
}

/// Admin screens that list accounts.
pub fn admin_router() -> Router<AppState> {
    Router::new().route("/users", get(list_users))
}

fn client_ip(addr: Option<ConnectInfo<SocketAddr>>, headers: &HeaderMap) -> String {
    let peer_is_loopback = addr
        .as_ref()
        .map(|ConnectInfo(socket)| socket.ip().is_loopback())
        .unwrap_or(false);
    // Nginx terminates TLS on this host and forwards the real client address.
    if peer_is_loopback
        && let Some(value) = headers
            .get("x-real-ip")
            .and_then(|value| value.to_str().ok())
            .map(str::trim)
            .filter(|value| !value.is_empty())
    {
        return value.to_string();
    }
    addr.map(|ConnectInfo(socket)| socket.ip().to_string())
        .unwrap_or_else(|| "unknown".to_string())
}

fn limit_auth(state: &AppState, ip: &str, bucket: &str) -> Result<(), AppError> {
    if state
        .limits
        .allow(&format!("{bucket}:{ip}"), 20, Duration::from_secs(15 * 60))
    {
        Ok(())
    } else {
        Err(AppError::too_many_requests("Too many attempts, try later"))
    }
}

fn remember_flag(value: Option<bool>) -> bool {
    value.unwrap_or(true)
}

async fn register(
    State(state): State<AppState>,
    addr: Option<ConnectInfo<SocketAddr>>,
    headers: HeaderMap,
    Json(body): Json<RegisterRequest>,
) -> Result<impl IntoResponse, AppError> {
    limit_auth(&state, &client_ip(addr, &headers), "register")?;
    let user = identity_use_cases::register(
        &state,
        &body.email,
        &body.password,
        &body.full_name,
        &body.phone,
    )
    .await?;
    let remember = remember_flag(body.remember);
    let mode = parse_client_mode(body.client_mode.as_deref())?;
    let token = create_session(&state, user.id, remember).await?;
    Ok(auth_response(&state, user, token, remember, mode))
}

async fn login(
    State(state): State<AppState>,
    addr: Option<ConnectInfo<SocketAddr>>,
    headers: HeaderMap,
    Json(body): Json<LoginRequest>,
) -> Result<impl IntoResponse, AppError> {
    limit_auth(&state, &client_ip(addr, &headers), "login")?;
    let user = identity_use_cases::login(&state, &body.email, &body.password).await?;
    let remember = remember_flag(body.remember);
    let mode = parse_client_mode(body.client_mode.as_deref())?;
    let token = create_session(&state, user.id, remember).await?;
    Ok(auth_response(&state, user, token, remember, mode))
}

fn auth_response(
    state: &AppState,
    user: UserRow,
    token: String,
    remember: bool,
    mode: ClientMode,
) -> axum::response::Response {
    let admin = user.role == "admin";
    let body = Json(AuthResponse {
        success: true,
        user,
        token: (mode == ClientMode::Token).then_some(token.clone()),
    });
    if mode == ClientMode::Token {
        body.into_response()
    } else {
        let cookie = if admin {
            crate::adapters::http::auth::admin_session_cookie(state, &token, remember)
        } else {
            session_cookie(state, &token, remember)
        };
        ([(header::SET_COOKIE, cookie)], body).into_response()
    }
}

async fn logout(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, AppError> {
    if let Some(token) = session_token(&headers) {
        delete_session(&state, &token).await?;
    }
    Ok((
        [(header::SET_COOKIE, clear_cookie(&state))],
        Json(serde_json::json!({ "success": true })),
    ))
}

async fn me(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<AuthResponse>, AppError> {
    let user = current_user(&state, &headers).await?;
    Ok(Json(AuthResponse {
        success: true,
        user,
        token: None,
    }))
}

async fn admin_me(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<AuthResponse>, AppError> {
    let user = current_admin(&state, &headers).await?;
    Ok(Json(AuthResponse {
        success: true,
        user,
        token: None,
    }))
}

async fn admin_logout(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, AppError> {
    if let Some(token) = admin_session_token(&headers) {
        delete_session(&state, &token).await?;
    }
    Ok((
        [(header::SET_COOKIE, clear_admin_cookie(&state))],
        Json(serde_json::json!({ "success": true })),
    ))
}

async fn forgot_password(
    State(state): State<AppState>,
    addr: Option<ConnectInfo<SocketAddr>>,
    headers: HeaderMap,
    Json(body): Json<ForgotPasswordRequest>,
) -> Result<Json<serde_json::Value>, AppError> {
    limit_auth(&state, &client_ip(addr, &headers), "password-forgot")?;
    let reset_url = identity_use_cases::forgot_password(&state, &body.email).await?;
    let mut response = serde_json::json!({ "success": true });
    if let Some(url) = reset_url {
        response["resetUrl"] = serde_json::Value::String(url);
    }
    Ok(Json(response))
}

async fn reset_password(
    State(state): State<AppState>,
    addr: Option<ConnectInfo<SocketAddr>>,
    headers: HeaderMap,
    Json(body): Json<ResetPasswordRequest>,
) -> Result<Json<serde_json::Value>, AppError> {
    limit_auth(&state, &client_ip(addr, &headers), "password-reset")?;
    identity_use_cases::reset_password(&state, &body.token, &body.password).await?;
    Ok(Json(serde_json::json!({ "success": true })))
}

async fn change_password(
    State(state): State<AppState>,
    addr: Option<ConnectInfo<SocketAddr>>,
    headers: HeaderMap,
    Json(body): Json<ChangePasswordRequest>,
) -> Result<Json<serde_json::Value>, AppError> {
    limit_auth(&state, &client_ip(addr, &headers), "password-change")?;
    let user = current_user(&state, &headers).await?;
    let token =
        session_token(&headers).ok_or_else(|| AppError::Unauthorized("Not signed in".into()))?;
    identity_use_cases::change_password(
        &state,
        user.id,
        &body.current_password,
        &body.new_password,
        &state.tokens.hash_token(&token),
    )
    .await?;
    Ok(Json(serde_json::json!({ "success": true })))
}

async fn admin_change_password(
    State(state): State<AppState>,
    addr: Option<ConnectInfo<SocketAddr>>,
    headers: HeaderMap,
    Json(body): Json<ChangePasswordRequest>,
) -> Result<Json<serde_json::Value>, AppError> {
    limit_auth(&state, &client_ip(addr, &headers), "password-change")?;
    let user = current_admin(&state, &headers).await?;
    let token = admin_session_token(&headers)
        .ok_or_else(|| AppError::Unauthorized("Not signed in".into()))?;
    identity_use_cases::change_password(
        &state,
        user.id,
        &body.current_password,
        &body.new_password,
        &state.tokens.hash_token(&token),
    )
    .await?;
    Ok(Json(serde_json::json!({ "success": true })))
}

async fn list_users(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<crate::application::records::AdminUserResponse>>, AppError> {
    crate::adapters::http::auth::current_admin(&state, &headers).await?;
    Ok(Json(identity_use_cases::list_users(&state).await?))
}
