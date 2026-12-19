//! Marketer signup, sign-in, and public discount codes.

use crate::domain::digits_only;
use crate::domain::identity::{normalize_email, valid_email};
use crate::domain::marketers::normalize_code;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::marketers::{MarketerMe, NewMarketer};
use uuid::Uuid;

pub async fn default_rates(pool: &db::DbPool) -> Result<(f64, f64), AppError> {
    Ok(db::marketers::default_rates(pool).await?)
}

pub async fn account_taken(pool: &db::DbPool, email: &str) -> Result<bool, AppError> {
    Ok(db::marketers::account_taken(pool, email).await?)
}

pub async fn apply_marketer(
    pool: &db::DbPool,
    full_name: &str,
    email: &str,
    phone: &str,
    password: &str,
    instagram: &str,
    whatsapp: &str,
    note: &str,
) -> Result<(Uuid, MarketerMe), AppError> {
    let full_name = full_name.trim();
    if full_name.is_empty() {
        return Err(AppError::validation_error("Full name is required"));
    }
    let email = normalize_email(email);
    if !valid_email(&email) {
        return Err(AppError::validation_error("A valid email is required"));
    }
    let digits = digits_only(phone);
    if !(8..=15).contains(&digits.len()) {
        return Err(AppError::validation_error("Phone number is not valid"));
    }
    if !crate::infrastructure::security::password_length_ok(password) {
        return Err(AppError::validation_error(
            "Password must be between 8 and 128 characters",
        ));
    }
    if db::marketers::account_taken(pool, &email).await? {
        return Err(AppError::validation_error(
            "This email is already registered",
        ));
    }
    let (discount_pct, commission_pct) = db::marketers::default_rates(pool).await?;
    let password_hash = crate::infrastructure::security::hash_secret_async(password.to_string())
        .await
        .map_err(AppError::Internal)?;
    let id = Uuid::new_v4();
    db::marketers::insert_marketer(
        pool,
        &NewMarketer {
            id,
            email: &email,
            password_hash: &password_hash,
            full_name,
            phone: phone.trim(),
            instagram: instagram.trim(),
            whatsapp: whatsapp.trim(),
            note: note.trim(),
        },
        discount_pct,
        commission_pct,
    )
    .await?;
    let me = db::marketers::load_me(pool, id)
        .await?
        .ok_or_else(|| AppError::Forbidden("Marketer account required".into()))?;
    Ok((id, me))
}

pub async fn login_marketer(
    pool: &db::DbPool,
    email: &str,
    password: &str,
) -> Result<(Uuid, MarketerMe), AppError> {
    let email = normalize_email(email);
    if email.is_empty() || password.is_empty() {
        return Err(AppError::Unauthorized("Wrong email or password".into()));
    }
    let (id, hash) = db::marketers::find_marketer_login(pool, &email)
        .await?
        .ok_or_else(|| AppError::Unauthorized("Wrong email or password".into()))?;
    if password.len() > crate::infrastructure::security::PASSWORD_MAX_LEN
        || !crate::infrastructure::security::verify_secret_async(password.to_string(), hash).await
    {
        return Err(AppError::Unauthorized("Wrong email or password".into()));
    }
    let me = db::marketers::load_me(pool, id)
        .await?
        .ok_or_else(|| AppError::Forbidden("Marketer account required".into()))?;
    Ok((id, me))
}

pub async fn load_me(pool: &db::DbPool, id: Uuid) -> Result<MarketerMe, AppError> {
    db::marketers::load_me(pool, id)
        .await?
        .ok_or_else(|| AppError::Forbidden("Marketer account required".into()))
}

pub async fn code_info(pool: &db::DbPool, code: &str) -> Result<db::marketers::CodeInfo, AppError> {
    let code = normalize_code(code);
    db::marketers::code_info(pool, &code)
        .await?
        .ok_or_else(|| AppError::coupon("Invalid discount code"))
}
