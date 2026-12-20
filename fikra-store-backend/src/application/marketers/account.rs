//! Marketer signup, sign-in, and public discount codes.

use crate::domain::digits_only;
use crate::domain::marketers::{
    normalize_code, valid_channels, valid_note, valid_payouts, valid_profile_link,
};
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::identity::UserRow;
use crate::infrastructure::db::marketers::{
    ConvertMarketer, MarketerMe, PayoutDetails, PayoutMethod,
};
use uuid::Uuid;

/// A merchant, or a customer waiting on a merchant application, cannot join as a marketer.
pub async fn customer_blocks_marketer(pool: &db::DbPool, user: &UserRow) -> Result<bool, AppError> {
    if user.role != "customer" {
        return Ok(false);
    }
    phone_blocks_marketer(pool, &user.phone).await
}

async fn phone_blocks_marketer(pool: &db::DbPool, phone: &str) -> Result<bool, AppError> {
    let tier = db::customers::tier_for_phone(pool, phone).await?;
    if tier == "half" || tier == "wholesale" {
        return Ok(true);
    }
    let digits = digits_only(phone);
    if digits.is_empty() {
        return Ok(false);
    }
    let Some(application) = db::customers::find_application_by_phone(pool, &digits).await? else {
        return Ok(false);
    };
    Ok(application.status == "pending" || application.status == "approved")
}

pub async fn default_rates(pool: &db::DbPool) -> Result<(f64, f64), AppError> {
    Ok(db::marketers::default_rates(pool).await?)
}

pub async fn account_taken(pool: &db::DbPool, email: &str) -> Result<bool, AppError> {
    Ok(db::marketers::account_taken(pool, email).await?)
}

pub struct ApplyInput<'a> {
    pub channels: &'a [String],
    pub link: &'a str,
    pub note: &'a str,
    pub methods: &'a [(String, String)],
    pub fav: &'a str,
    pub agree: bool,
}

/// Convert the signed-in retail customer into a pending marketer.
pub async fn apply_marketer(
    pool: &db::DbPool,
    user: &UserRow,
    input: ApplyInput<'_>,
) -> Result<MarketerMe, AppError> {
    if user.role != "customer" {
        return Err(AppError::Forbidden("Customer session required".into()));
    }
    if !input.agree {
        return Err(AppError::validation_error("You must agree to the terms"));
    }
    if customer_blocks_marketer(pool, user).await? {
        return Err(AppError::Forbidden(
            "A merchant account cannot join as a marketer".into(),
        ));
    }
    if db::marketers::marketer_phone_taken(pool, &user.phone).await? {
        return Err(AppError::Forbidden(
            "This phone already belongs to a marketer account".into(),
        ));
    }

    let channels = valid_channels(input.channels)?;
    let link = valid_profile_link(input.link)?;
    let note = valid_note(input.note)?;
    let (payouts, fav) = valid_payouts(input.methods, input.fav)?;

    let instagram = if channels.iter().any(|item| item == "instagram") {
        link.clone()
    } else {
        String::new()
    };
    let whatsapp = if channels.iter().any(|item| item == "whatsapp") {
        user.phone.clone()
    } else {
        String::new()
    };
    let channels_json = serde_json::to_string(&channels)?;
    let payout_json = serde_json::to_string(
        &payouts
            .iter()
            .map(|item| PayoutMethod {
                k: item.k.clone(),
                details: PayoutDetails {
                    number: item.number.clone(),
                },
            })
            .collect::<Vec<_>>(),
    )?;

    let (discount_pct, commission_pct) = db::marketers::default_rates(pool).await?;
    let converted = db::marketers::convert_customer_to_marketer(
        pool,
        &ConvertMarketer {
            user_id: user.id,
            instagram: &instagram,
            whatsapp: &whatsapp,
            note: &note,
            channels: &channels_json,
            profile_link: &link,
            payout_methods: &payout_json,
            payout_fav: &fav,
        },
        discount_pct,
        commission_pct,
    )
    .await?;
    if !converted {
        return Err(AppError::Forbidden("Customer session required".into()));
    }
    load_me(pool, user.id).await
}

pub async fn login_marketer(
    pool: &db::DbPool,
    email: &str,
    password: &str,
) -> Result<(Uuid, MarketerMe), AppError> {
    let email = crate::domain::identity::normalize_email(email);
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
