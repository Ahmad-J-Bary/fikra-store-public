use crate::auth::{
    clear_cookie, create_session, current_user, delete_session, session_cookie, session_token, UserRow,
};
use crate::errors::AppError;
use crate::state::AppState;
use argon2::password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, SaltString};
use argon2::{Argon2, PasswordVerifier};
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

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/register", post(register))
        .route("/login", post(login))
        .route("/logout", post(logout))
        .route("/me", get(me))
}

async fn register(
    State(state): State<AppState>,
    Json(body): Json<RegisterRequest>,
) -> Result<impl IntoResponse, AppError> {
    let email = body.email.trim().to_lowercase();
    if !email.contains('@') {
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

    let taken: Option<Uuid> = sqlx::query_scalar("SELECT id FROM users WHERE email = $1")
        .bind(&email)
        .fetch_optional(pool)
        .await?;
    if taken.is_some() {
        return Err(AppError::validation_error("This email is already registered"));
    }

    let hash = hash_password(&body.password)?;

    let id = Uuid::new_v4();
    sqlx::query(
        "INSERT INTO users (id, email, password_hash, full_name, phone) VALUES ($1,$2,$3,$4,$5)",
    )
    .bind(id)
    .bind(&email)
    .bind(hash)
    .bind(body.full_name.trim())
    .bind(body.phone.unwrap_or_default())
    .execute(pool)
    .await?;

    let user = load_user(&state, id).await?;
    let token = create_session(&state, id).await?;
    Ok(([(header::SET_COOKIE, session_cookie(&token))], Json(AuthResponse { success: true, user })))
}

async fn login(
    State(state): State<AppState>,
    Json(body): Json<LoginRequest>,
) -> Result<impl IntoResponse, AppError> {
    let pool = state.db()?;
    let row: Option<(Uuid, String)> =
        sqlx::query_as("SELECT id, password_hash FROM users WHERE email = $1")
            .bind(body.email.trim().to_lowercase())
            .fetch_optional(pool)
            .await?;

    let (id, hash) = row.ok_or_else(|| AppError::Unauthorized("Wrong email or password".into()))?;

    if !verify_password(&body.password, &hash) {
        return Err(AppError::Unauthorized("Wrong email or password".into()));
    }

    let user = load_user(&state, id).await?;
    let token = create_session(&state, id).await?;
    Ok(([(header::SET_COOKIE, session_cookie(&token))], Json(AuthResponse { success: true, user })))
}

async fn logout(State(state): State<AppState>, headers: HeaderMap) -> Result<impl IntoResponse, AppError> {
    if let Some(token) = session_token(&headers) {
        delete_session(&state, &token).await?;
    }
    Ok(([(header::SET_COOKIE, clear_cookie())], Json(serde_json::json!({ "success": true }))))
}

async fn me(State(state): State<AppState>, headers: HeaderMap) -> Result<Json<AuthResponse>, AppError> {
    let user = current_user(&state, &headers).await?;
    Ok(Json(AuthResponse { success: true, user }))
}

/// Hash a password with Argon2 for a new account.
pub fn hash_password(password: &str) -> Result<String, AppError> {
    let salt = SaltString::generate(&mut OsRng);
    Argon2::default()
        .hash_password(password.as_bytes(), &salt)
        .map_err(|_| AppError::Internal("Could not hash password".into()))
        .map(|hash| hash.to_string())
}

/// True when the password matches the stored Argon2 hash.
pub fn verify_password(password: &str, hash: &str) -> bool {
    let Ok(parsed) = PasswordHash::new(hash) else {
        return false;
    };
    Argon2::default()
        .verify_password(password.as_bytes(), &parsed)
        .is_ok()
}

async fn load_user(state: &AppState, id: Uuid) -> Result<UserRow, AppError> {
    let pool = state.db()?;
    let user = sqlx::query_as::<_, UserRow>(
        "SELECT id, email, full_name, phone, role, is_active, price_tier FROM users WHERE id = $1",
    )
    .bind(id)
    .fetch_one(pool)
    .await?;
    Ok(user)
}
