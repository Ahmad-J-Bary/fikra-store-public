//! Register, sign in, reset a password, and list accounts.

use crate::application::records::{AdminUserResponse, UserRow};
use crate::domain::digits_only;
use crate::domain::identity::{self, PASSWORD_RESET_HOURS};
use crate::errors::AppError;
use crate::state::AppState;
use chrono::Duration;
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
    if !state.passwords.length_ok(password) {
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
    if state.store.email_taken(&email).await? {
        return Err(AppError::validation_error(
            "This email is already registered",
        ));
    }
    let hash = state
        .passwords
        .hash(password.to_string())
        .await
        .map_err(AppError::Internal)?;
    let id = Uuid::new_v4();
    state
        .store
        .insert_user(id, &email, &hash, full_name.trim(), phone.trim())
        .await?;
    state.store.apply_phone_tier(id).await?;
    state.store.load_user(id).await
}

pub async fn login(state: &AppState, email: &str, password: &str) -> Result<UserRow, AppError> {
    if password.len() > state.passwords.max_len() {
        return Err(AppError::Unauthorized("Wrong email or password".into()));
    }
    let email = identity::normalize_email(email);
    let (id, hash) = state
        .store
        .find_credentials(&email)
        .await?
        .ok_or_else(|| AppError::Unauthorized("Wrong email or password".into()))?;
    if !state.passwords.verify(password.to_string(), hash).await {
        return Err(AppError::Unauthorized("Wrong email or password".into()));
    }
    let user = state.store.load_user(id).await?;
    if !user.is_active {
        return Err(AppError::Unauthorized("Wrong email or password".into()));
    }
    state.store.apply_phone_tier(id).await?;
    state.store.load_user(id).await
}

/// Always succeeds for a well-formed email so the response does not reveal accounts.
/// In local development without SMTP the reset URL is returned for opening by hand.
pub async fn forgot_password(state: &AppState, email: &str) -> Result<Option<String>, AppError> {
    let email = identity::normalize_email(email);
    if !identity::valid_email(&email) {
        return Err(AppError::validation_error("A valid email is required"));
    }
    let Some((user_id, account_email, _)) = state.store.find_reset_user(&email).await? else {
        return Ok(None);
    };

    let token = format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple());
    let token_hash = state.tokens.hash_token(&token);
    state
        .store
        .replace_reset_token(
            Uuid::new_v4(),
            user_id,
            &token_hash,
            state.clock.now() + Duration::hours(PASSWORD_RESET_HOURS),
        )
        .await?;

    let reset_url = format!(
        "{}/reset-password?token={token}",
        state.config.public_store_url
    );

    if state.mail.is_configured() {
        state
            .mail
            .send_password_reset(&account_email, &reset_url)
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
    if !state.passwords.length_ok(password) {
        return Err(AppError::validation_error(
            "Password must be between 8 and 128 characters",
        ));
    }
    let token_hash = state.tokens.hash_token(token.trim());
    let user_id = state
        .store
        .consume_reset_token(&token_hash)
        .await?
        .ok_or_else(|| AppError::validation_error("This reset link is invalid or expired"))?;
    let hash = state
        .passwords
        .hash(password.to_string())
        .await
        .map_err(AppError::Internal)?;
    state.store.update_password(user_id, &hash).await?;
    state.store.delete_user_sessions(user_id).await?;
    Ok(())
}

/// Change the signed-in user's password. The current session stays; other sessions end.
pub async fn change_password(
    state: &AppState,
    user_id: Uuid,
    current_password: &str,
    new_password: &str,
    current_token_hash: &str,
) -> Result<(), AppError> {
    if current_password.is_empty() {
        return Err(AppError::validation_error("Current password is required"));
    }
    if current_password.len() > state.passwords.max_len() {
        return Err(AppError::Unauthorized("Wrong current password".into()));
    }
    if !state.passwords.length_ok(new_password) {
        return Err(AppError::validation_error(
            "Password must be between 8 and 128 characters",
        ));
    }
    if new_password == current_password {
        return Err(AppError::validation_error("New password must be different"));
    }
    let hash = state
        .store
        .find_password_hash(user_id)
        .await?
        .ok_or_else(|| AppError::Unauthorized("Wrong current password".into()))?;
    if !state
        .passwords
        .verify(current_password.to_string(), hash)
        .await
    {
        return Err(AppError::Unauthorized("Wrong current password".into()));
    }
    let next_hash = state
        .passwords
        .hash(new_password.to_string())
        .await
        .map_err(AppError::Internal)?;
    state.store.update_password(user_id, &next_hash).await?;
    state.store.invalidate_reset_tokens(user_id).await?;
    state
        .store
        .delete_other_sessions(user_id, current_token_hash)
        .await?;
    Ok(())
}

pub async fn list_users(state: &AppState) -> Result<Vec<AdminUserResponse>, AppError> {
    state.store.list_users().await
}
