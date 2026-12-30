//! Marketer signup, sign-in, and public discount codes.

use crate::application::records::{
    CodeInfo, ConvertMarketer, MarketerMe, PayoutDetails, PayoutMethod, UserRow,
};
use crate::domain::customers::coupon_allowed;
use crate::domain::digits_only;
use crate::domain::marketers::{
    code_window_open, encode_profile_links, normalize_code, parse_profile_links, valid_channels,
    valid_note, valid_payouts,
};
use crate::errors::AppError;
use crate::state::AppState;
use uuid::Uuid;

/// A merchant, or a customer waiting on a merchant application, cannot join as a marketer.
pub async fn customer_blocks_marketer(state: &AppState, user: &UserRow) -> Result<bool, AppError> {
    if user.role != "customer" {
        return Ok(false);
    }
    phone_blocks_marketer(state, &user.phone).await
}

async fn phone_blocks_marketer(state: &AppState, phone: &str) -> Result<bool, AppError> {
    let tier = state.store.tier_for_phone(phone).await?;
    if tier == "half" || tier == "wholesale" {
        return Ok(true);
    }
    let digits = digits_only(phone);
    if digits.is_empty() {
        return Ok(false);
    }
    let Some(application) = state.store.find_application_by_phone(&digits).await? else {
        return Ok(false);
    };
    Ok(application.status == "pending" || application.status == "approved")
}

pub async fn default_rates(state: &AppState) -> Result<(f64, f64), AppError> {
    state.store.default_rates().await
}

pub async fn account_taken(state: &AppState, email: &str) -> Result<bool, AppError> {
    state.store.account_taken(email).await
}

pub struct ApplyInput<'a> {
    pub channels: &'a [String],
    pub link: &'a str,
    pub links: &'a [(String, String)],
    pub note: &'a str,
    pub methods: &'a [(String, String)],
    pub fav: &'a str,
    pub agree: bool,
}

/// Convert the signed-in retail customer into a pending marketer.
pub async fn apply_marketer(
    state: &AppState,
    user: &UserRow,
    input: ApplyInput<'_>,
) -> Result<MarketerMe, AppError> {
    if user.role != "customer" {
        return Err(AppError::Forbidden("Customer session required".into()));
    }
    if !input.agree {
        return Err(AppError::validation_error("You must agree to the terms"));
    }
    if customer_blocks_marketer(state, user).await? {
        return Err(AppError::Forbidden(
            "A merchant account cannot join as a marketer".into(),
        ));
    }
    if state.store.marketer_phone_taken(&user.phone).await? {
        return Err(AppError::Forbidden(
            "This phone already belongs to a marketer account".into(),
        ));
    }

    let channels = valid_channels(input.channels)?;
    let link = encode_profile_links(&channels, input.links, input.link)?;
    let note = valid_note(input.note)?;
    let (payouts, fav) = valid_payouts(input.methods, input.fav)?;
    let channel_links = parse_profile_links(&link);

    let instagram = if let Some(instagram) = channel_links.get("instagram") {
        instagram.clone()
    } else if channel_links.is_empty() && channels.iter().any(|item| item == "instagram") {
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

    let (discount_pct, commission_pct) = state.store.default_rates().await?;
    let converted = state
        .store
        .convert_customer_to_marketer(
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
    load_me(state, user.id).await
}

pub async fn login_marketer(
    state: &AppState,
    email: &str,
    password: &str,
) -> Result<(Uuid, MarketerMe), AppError> {
    let email = crate::domain::identity::normalize_email(email);
    if email.is_empty() || password.is_empty() {
        return Err(AppError::Unauthorized("Wrong email or password".into()));
    }
    let (id, hash) = state
        .store
        .find_marketer_login(&email)
        .await?
        .ok_or_else(|| AppError::Unauthorized("Wrong email or password".into()))?;
    if password.len() > state.passwords.max_len()
        || !state.passwords.verify(password.to_string(), hash).await
    {
        return Err(AppError::Unauthorized("Wrong email or password".into()));
    }
    let me = state
        .store
        .load_marketer_me(id)
        .await?
        .ok_or_else(|| AppError::Forbidden("Marketer account required".into()))?;
    Ok((id, me))
}

pub async fn load_me(state: &AppState, id: Uuid) -> Result<MarketerMe, AppError> {
    state
        .store
        .load_marketer_me(id)
        .await?
        .ok_or_else(|| AppError::Forbidden("Marketer account required".into()))
}

pub async fn code_info(
    state: &AppState,
    code: &str,
    user: Option<&UserRow>,
) -> Result<CodeInfo, AppError> {
    if let Some(user) = user
        && !coupon_allowed(&user.role, &user.price_tier)
    {
        return Err(AppError::coupon(if user.role == "marketer" {
            "Marketers cannot use a discount code"
        } else {
            "Wholesale accounts cannot use a discount code"
        }));
    }
    let code = normalize_code(code);
    let found = state
        .store
        .marketer_code_lookup(&code)
        .await?
        .ok_or_else(|| AppError::coupon("Invalid discount code"))?;
    if !found.customer_discount_pct.is_finite() || found.customer_discount_pct <= 0.0 {
        return Err(AppError::coupon("Invalid discount code"));
    }
    let now = state.clock.now();
    if !found.code_active || found.status != "active" || !found.user_active {
        return Err(AppError::coupon("Discount code is inactive"));
    }
    if found.code_starts_at.is_some_and(|start| now < start) {
        return Err(AppError::coupon("Discount code is not active yet"));
    }
    if found.code_ends_at.is_some_and(|end| now > end) {
        return Err(AppError::coupon("Discount code has expired"));
    }
    if !code_window_open(
        found.status == "active" && found.user_active,
        found.code_active,
        found.code_starts_at,
        found.code_ends_at,
        now,
    ) {
        return Err(AppError::coupon("Invalid discount code"));
    }
    Ok(CodeInfo {
        code: found.code,
        customer_discount_pct: found.customer_discount_pct,
    })
}
