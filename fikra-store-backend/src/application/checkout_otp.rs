//! Phone verification for checkout: request a code, verify it, get a customer session.

use crate::domain::digits_only;
use crate::domain::identity::SESSION_DAYS;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::identity::UserRow;
use crate::infrastructure::security;
use crate::state::AppState;
use chrono::{Duration, Utc};
use uuid::Uuid;

/// A six digit code from a random UUID.
pub fn generate_code() -> String {
    let value = (Uuid::new_v4().as_u128() % 1_000_000) as u32;
    format!("{value:06}")
}

fn valid_phone(raw: &str) -> Result<String, AppError> {
    let phone = digits_only(raw);
    if !(8..=15).contains(&phone.len()) {
        return Err(AppError::validation_error("رقم الهاتف غير صالح"));
    }
    Ok(phone)
}

pub async fn request_otp(state: &AppState, raw_phone: &str) -> Result<(), AppError> {
    let phone = valid_phone(raw_phone)?;
    let pool = state.db()?;
    let now = Utc::now();

    // Resend cooldown applies to the newest code for this phone.
    if let Some(last) = db::otp::latest_challenge(pool, &phone).await? {
        let cooldown = Duration::seconds(state.config.otp.resend_cooldown_seconds);
        if last.created_at + cooldown > now {
            return Err(AppError::validation_error(
                "يرجى الانتظار قبل طلب رمز جديد",
            ));
        }
    }

    let code = generate_code();
    let hash = security::hash_secret(&code).map_err(AppError::Internal)?;
    let expires_at = now + Duration::seconds(state.config.otp.ttl_seconds);
    db::otp::insert_challenge(pool, Uuid::new_v4(), &phone, &hash, expires_at).await?;
    state
        .otp
        .send(&phone, &code)
        .await
        .map_err(|err| AppError::service_unavailable(&err))?;
    Ok(())
}

pub async fn verify_otp(
    state: &AppState,
    raw_phone: &str,
    code: &str,
) -> Result<(UserRow, String), AppError> {
    let phone = valid_phone(raw_phone)?;
    let pool = state.db()?;
    let challenge = db::otp::latest_challenge(pool, &phone)
        .await?
        .ok_or_else(|| AppError::validation_error("اطلب رمز التحقق أولاً"))?;

    if challenge.consumed_at.is_some() {
        return Err(AppError::validation_error("تم استخدام هذا الرمز مسبقاً"));
    }
    if challenge.expires_at <= Utc::now() {
        return Err(AppError::validation_error("انتهت صلاحية الرمز"));
    }
    if challenge.attempts >= state.config.otp.max_attempts {
        return Err(AppError::validation_error(
            "محاولات كثيرة، اطلب رمزاً جديداً",
        ));
    }
    if !security::verify_secret(code.trim(), &challenge.code_hash) {
        db::otp::increment_attempts(pool, challenge.id).await?;
        return Err(AppError::validation_error("الرمز غير صحيح"));
    }
    // Consume the code once, even when two requests arrive together.
    if !db::otp::consume(pool, challenge.id).await? {
        return Err(AppError::validation_error("تم استخدام هذا الرمز مسبقاً"));
    }

    let user = db::identity::upsert_customer_by_phone(pool, &phone, "").await?;
    let token = Uuid::new_v4().to_string();
    db::identity::insert_session(
        pool,
        &token,
        user.id,
        Utc::now() + Duration::days(SESSION_DAYS),
    )
    .await?;
    Ok((user, token))
}
