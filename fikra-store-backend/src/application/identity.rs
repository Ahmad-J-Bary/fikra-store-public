//! Register, sign in, reset a password, and list accounts.

use crate::domain::digits_only;
use crate::domain::identity::{self, PASSWORD_RESET_HOURS};
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::identity::UserRow;
use crate::infrastructure::mail;
use crate::infrastructure::security;
use crate::state::AppState;
use chrono::{Duration, Utc};
use uuid::Uuid;

pub async fn register(
    state: &AppState,
    email: &str,
    password: &str,
    full_name: &str,
    phone: &str,
) -> Result<UserRow, AppError> {
    let email = identity::normalize_email(email);
    if !identity::valid_email(&email) {
        return Err(AppError::validation_error("A valid email is required"));
    }
    if !security::password_length_ok(password) {
        return Err(AppError::validation_error(
            "Password must be between 8 and 128 characters",
        ));
    }
    if full_name.trim().is_empty() {
        return Err(AppError::validation_error("Full name is required"));
    }
    let digits = digits_only(phone);
    if !(8..=15).contains(&digits.len()) {
        return Err(AppError::validation_error("Phone number is not valid"));
    }
    let pool = state.db()?;
    if db::identity::email_taken(pool, &email).await? {
        return Err(AppError::validation_error(
            "This email is already registered",
        ));
    }
    let hash = security::hash_secret_async(password.to_string())
        .await
        .map_err(AppError::Internal)?;
    let id = Uuid::new_v4();
    db::identity::insert_user(pool, id, &email, &hash, full_name.trim(), phone.trim()).await?;
    db::customers::apply_phone_tier(pool, id).await?;
    Ok(db::identity::load_user(pool, id).await?)
}

pub async fn login(state: &AppState, email: &str, password: &str) -> Result<UserRow, AppError> {
    if password.len() > security::PASSWORD_MAX_LEN {
        return Err(AppError::Unauthorized("Wrong email or password".into()));
    }
    let pool = state.db()?;
    let email = identity::normalize_email(email);
    let (id, hash) = db::identity::find_credentials(pool, &email)
        .await?
        .ok_or_else(|| AppError::Unauthorized("Wrong email or password".into()))?;
    if !security::verify_secret_async(password.to_string(), hash).await {
        return Err(AppError::Unauthorized("Wrong email or password".into()));
    }
    let user = db::identity::load_user(pool, id).await?;
    if !user.is_active {
        return Err(AppError::Unauthorized("Wrong email or password".into()));
    }
    db::customers::apply_phone_tier(pool, id).await?;
    Ok(db::identity::load_user(pool, id).await?)
}

/// Always succeeds for a well-formed email so the response does not reveal accounts.
/// In local development without SMTP the reset URL is returned for opening by hand.
pub async fn forgot_password(state: &AppState, email: &str) -> Result<Option<String>, AppError> {
    let email = identity::normalize_email(email);
    if !identity::valid_email(&email) {
        return Err(AppError::validation_error("A valid email is required"));
    }
    let pool = state.db()?;
    let Some((user_id, account_email, _)) = db::identity::find_reset_user(pool, &email).await?
    else {
        return Ok(None);
    };

    let token = format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple());
    let token_hash = security::hash_token(&token);
    db::identity::replace_reset_token(
        pool,
        Uuid::new_v4(),
        user_id,
        &token_hash,
        Utc::now() + Duration::hours(PASSWORD_RESET_HOURS),
    )
    .await?;

    let reset_url = format!(
        "{}/reset-password?token={token}",
        state.config.public_store_url
    );

    if state.config.mail.is_configured() {
        mail::send_password_reset(&state.config.mail, &account_email, &reset_url)
            .await
            .map_err(|err| {
                tracing::error!("password reset mail failed");
                AppError::service_unavailable(&err)
            })?;
        return Ok(None);
    }

    if state.config.expose_reset_link() {
        return Ok(Some(reset_url));
    }

    tracing::error!("password reset mail is not configured");
    Err(AppError::service_unavailable(
        "Password reset mail is not available",
    ))
}

pub async fn reset_password(state: &AppState, token: &str, password: &str) -> Result<(), AppError> {
    if token.trim().is_empty() {
        return Err(AppError::validation_error("Reset token is required"));
    }
    if !security::password_length_ok(password) {
        return Err(AppError::validation_error(
            "Password must be between 8 and 128 characters",
        ));
    }
    let pool = state.db()?;
    let token_hash = security::hash_token(token.trim());
    let user_id = db::identity::consume_reset_token(pool, &token_hash)
        .await?
        .ok_or_else(|| AppError::validation_error("This reset link is invalid or expired"))?;
    let hash = security::hash_secret_async(password.to_string())
        .await
        .map_err(AppError::Internal)?;
    db::identity::update_password(pool, user_id, &hash).await?;
    db::identity::delete_user_sessions(pool, user_id).await?;
    Ok(())
}

pub async fn list_users(
    state: &AppState,
) -> Result<Vec<db::identity::AdminUserResponse>, AppError> {
    let pool = state.db()?;
    Ok(db::identity::list_users(pool).await?)
}
