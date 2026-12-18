//! Sign in, registration, sessions, and phone OTP for checkout.

use crate::adapters::http::auth::{
    clear_cookie, create_session, current_user, delete_session, session_cookie, session_token,
};
use crate::application::checkout_otp;
use crate::domain::identity;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::identity::UserRow;
use crate::infrastructure::security;
use crate::state::AppState;
use axum::extract::State;
use axum::http::{header, HeaderMap};
use axum::response::IntoResponse;
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Deserialize)]
pub struct RegisterRequest {
    pub email: String,
    pub password: String,
    pub full_name: String,
    pub phone: Option<String>,
}

#[derive(Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Serialize)]
pub struct AuthResponse {
    pub success: bool,
    pub user: UserRow,
}

#[derive(Deserialize)]
pub struct OtpRequest {
    pub phone: String,
}

#[derive(Deserialize)]
pub struct OtpVerifyRequest {
    pub phone: String,
    pub code: String,
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/register", post(register))
        .route("/login", post(login))
        .route("/logout", post(logout))
        .route("/me", get(me))
        .route("/otp/request", post(request_otp))
        .route("/otp/verify", post(verify_otp))
}

/// Admin screens that list accounts.
pub fn admin_router() -> Router<AppState> {
    Router::new().route("/users", get(list_users))
}

async fn register(
    State(state): State<AppState>,
    Json(body): Json<RegisterRequest>,
) -> Result<impl IntoResponse, AppError> {
    let email = identity::normalize_email(&body.email);
    if !identity::valid_email(&email) {
        return Err(AppError::validation_error("A valid email is required"));
    }
    if body.password.len() < 8 {
        return Err(AppError::validation_error(
            "Password must be at least 8 characters",
        ));
    }
    if body.full_name.trim().is_empty() {
        return Err(AppError::validation_error("Full name is required"));
    }
    let pool = state.db()?;
    if db::identity::email_taken(pool, &email).await? {
        return Err(AppError::validation_error("This email is already registered"));
    }
    let hash = security::hash_secret(&body.password).map_err(AppError::Internal)?;
    let id = Uuid::new_v4();
    db::identity::insert_user(
        pool,
        id,
        &email,
        &hash,
        body.full_name.trim(),
        &body.phone.unwrap_or_default(),
    )
    .await?;
    let user = db::identity::load_user(pool, id).await?;
    let token = create_session(&state, id).await?;
    Ok((
        [(header::SET_COOKIE, session_cookie(&token))],
        Json(AuthResponse { success: true, user }),
    ))
}

async fn login(
    State(state): State<AppState>,
    Json(body): Json<LoginRequest>,
) -> Result<impl IntoResponse, AppError> {
    let pool = state.db()?;
    let email = identity::normalize_email(&body.email);
    let (id, hash) = db::identity::find_credentials(pool, &email)
        .await?
        .ok_or_else(|| AppError::Unauthorized("Wrong email or password".into()))?;
    if !security::verify_secret(&body.password, &hash) {
        return Err(AppError::Unauthorized("Wrong email or password".into()));
    }
    let user = db::identity::load_user(pool, id).await?;
    let token = create_session(&state, id).await?;
    Ok((
        [(header::SET_COOKIE, session_cookie(&token))],
        Json(AuthResponse { success: true, user }),
    ))
}

async fn logout(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, AppError> {
    if let Some(token) = session_token(&headers) {
        delete_session(&state, &token).await?;
    }
    Ok((
        [(header::SET_COOKIE, clear_cookie())],
        Json(serde_json::json!({ "success": true })),
    ))
}

async fn me(State(state): State<AppState>, headers: HeaderMap) -> Result<Json<AuthResponse>, AppError> {
    let user = current_user(&state, &headers).await?;
    Ok(Json(AuthResponse { success: true, user }))
}

async fn request_otp(
    State(state): State<AppState>,
    Json(body): Json<OtpRequest>,
) -> Result<Json<serde_json::Value>, AppError> {
    checkout_otp::request_otp(&state, &body.phone).await?;
    Ok(Json(serde_json::json!({ "success": true })))
}

/// Check the code and open a customer session. The cookie carries the session.
async fn verify_otp(
    State(state): State<AppState>,
    Json(body): Json<OtpVerifyRequest>,
) -> Result<impl IntoResponse, AppError> {
    let (user, token) = checkout_otp::verify_otp(&state, &body.phone, &body.code).await?;
    Ok((
        [(header::SET_COOKIE, session_cookie(&token))],
        Json(AuthResponse { success: true, user }),
    ))
}

async fn list_users(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<db::identity::AdminUserResponse>>, AppError> {
    crate::adapters::http::auth::current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(db::identity::list_users(pool).await?))
}
