//! Register, sign in, and list accounts.

use crate::domain::identity;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::identity::UserRow;
use crate::infrastructure::security;
use crate::state::AppState;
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
    db::identity::insert_user(pool, id, &email, &hash, full_name.trim(), phone).await?;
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
    Ok(user)
}

pub async fn list_users(
    state: &AppState,
) -> Result<Vec<db::identity::AdminUserResponse>, AppError> {
    let pool = state.db()?;
    Ok(db::identity::list_users(pool).await?)
}
