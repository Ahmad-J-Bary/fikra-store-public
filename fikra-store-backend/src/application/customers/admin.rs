//! Admin customer use cases: tiers, the customer list, and merchant applications.

use crate::application::records::{CustomerDto, MerchantApplicationDto, PhoneTier};
use crate::errors::AppError;
use crate::state::AppState;
use uuid::Uuid;

const ALLOWED_TIERS: [&str; 3] = ["retail", "half", "wholesale"];

fn check_tier(tier: &str) -> Result<(), AppError> {
    if !ALLOWED_TIERS.contains(&tier) {
        return Err(AppError::validation_error("Unknown price tier"));
    }
    Ok(())
}

pub async fn set_phone_tier(
    state: &AppState,
    phone: &str,
    tier: &str,
) -> Result<PhoneTier, AppError> {
    check_tier(tier)?;
    let phone = phone.trim();
    if phone.is_empty() {
        return Err(AppError::validation_error("Phone is required"));
    }
    state.store.set_phone_tier(phone, tier).await
}

pub async fn list_customers(
    state: &AppState,
    limit: i64,
    offset: i64,
) -> Result<Vec<CustomerDto>, AppError> {
    state.store.list_customers(limit, offset).await
}

pub async fn set_user_tier(
    state: &AppState,
    id: Uuid,
    tier: &str,
) -> Result<CustomerDto, AppError> {
    check_tier(tier)?;
    state
        .store
        .set_user_tier(id, tier)
        .await?
        .ok_or_else(|| AppError::not_found("Customer not found"))
}

pub async fn list_applications(state: &AppState) -> Result<Vec<MerchantApplicationDto>, AppError> {
    let rows = state.store.list_applications().await?;
    let mut out = Vec::with_capacity(rows.len());
    for row in rows {
        let price_tier = state.store.tier_for_phone(&row.phone).await?;
        out.push(row.into_dto(price_tier));
    }
    Ok(out)
}

pub async fn reject_application(
    state: &AppState,
    id: Uuid,
    reason: &str,
) -> Result<MerchantApplicationDto, AppError> {
    let row = state
        .store
        .reject_application(id, reason)
        .await?
        .ok_or_else(|| AppError::not_found("Application not found"))?;
    let price_tier = state.store.tier_for_phone(&row.phone).await?;
    Ok(row.into_dto(price_tier))
}
