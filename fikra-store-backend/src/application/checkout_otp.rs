//! Phone verification for checkout: request a code, verify it, get a customer session.

use crate::domain::digits_only;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::identity::UserRow;
use crate::infrastructure::db::otp::IssueError;
use crate::infrastructure::security;
use crate::state::AppState;
use argon2::password_hash::rand_core::{OsRng, RngCore};
use chrono::{Duration, Utc};
use uuid::Uuid;

const OTP_SPACE: u32 = 1_000_000;
const OTP_UNBIASED_LIMIT: u32 = 4_294_000_000;

/// A six digit code from the operating system random source, without modulo bias.
pub fn generate_code() -> String {
    loop {
        let mut bytes = [0_u8; 4];
        OsRng.fill_bytes(&mut bytes);
        let value = u32::from_le_bytes(bytes);
        if value < OTP_UNBIASED_LIMIT {
            return format!("{:06}", value % OTP_SPACE);
        }
    }
}

fn valid_phone(raw: &str) -> Result<String, AppError> {
    let phone = digits_only(raw);
    if !(8..=15).contains(&phone.len()) {
        return Err(AppError::validation_error("رقم الهاتف غير صالح"));
    }
    Ok(phone)
}

/// Request a code. Production never returns it. Local development without
/// WhatsApp returns it so the login form can show it. The code is not logged.
pub async fn request_otp(state: &AppState, raw_phone: &str) -> Result<Option<String>, AppError> {
    let phone = valid_phone(raw_phone)?;
    if !state.limits.allow(
        &format!("otp-phone:{phone}"),
        8,
        std::time::Duration::from_secs(15 * 60),
    ) {
        return Err(AppError::too_many_requests(
            "محاولات كثيرة، حاول لاحقاً",
        ));
    }
    let pool = state.db()?;
    let code = generate_code();
    let hash = security::hash_secret_async(code.clone())
        .await
        .map_err(AppError::Internal)?;
    let challenge_id = Uuid::new_v4();
    let expires_at = Utc::now() + Duration::seconds(state.config.otp.ttl_seconds);
    match db::otp::issue_challenge(
        pool,
        challenge_id,
        &phone,
        &hash,
        expires_at,
        state.config.otp.resend_cooldown_seconds,
        state.config.otp.max_per_hour,
    )
    .await
    {
        Ok(()) => {}
        Err(IssueError::Cooldown) => {
            return Err(AppError::validation_error(
                "يرجى الانتظار قبل طلب رمز جديد",
            ));
        }
        Err(IssueError::HourlyCap) => {
            return Err(AppError::too_many_requests(
                "محاولات كثيرة، حاول لاحقاً",
            ));
        }
        Err(IssueError::Database(err)) => return Err(err.into()),
    }

    if let Err(err) = state.otp.send(&phone, &code).await {
        let _ = db::otp::delete_challenge(pool, challenge_id).await;
        return Err(AppError::service_unavailable(&err));
    }
    if state.config.expose_otp_in_response() {
        Ok(Some(code))
    } else {
        Ok(None)
    }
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

    let taken = db::otp::take_attempt(pool, challenge.id, state.config.otp.max_attempts)
        .await?
        .ok_or_else(|| AppError::validation_error("محاولات كثيرة، اطلب رمزاً جديداً"))?;

    if !security::verify_secret_async(code.trim().to_string(), taken.code_hash).await {
        return Err(AppError::validation_error("الرمز غير صحيح"));
    }
    if !db::otp::consume(pool, taken.id).await? {
        return Err(AppError::validation_error("تم استخدام هذا الرمز مسبقاً"));
    }

    let user = db::identity::upsert_customer_by_phone(pool, &phone, "").await?;
    if !user.is_active {
        return Err(AppError::Unauthorized("This account is disabled".into()));
    }
    let token = crate::adapters::http::auth::create_session(state, user.id).await?;
    Ok((user, token))
}
