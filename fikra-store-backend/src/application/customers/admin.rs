//! Admin customer use cases: tiers, the customer list, and merchant applications.

use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::customers::{CustomerDto, MerchantApplicationDto, PhoneTier};
use uuid::Uuid;

const ALLOWED_TIERS: [&str; 3] = ["retail", "half", "wholesale"];

fn check_tier(tier: &str) -> Result<(), AppError> {
    if !ALLOWED_TIERS.contains(&tier) {
        return Err(AppError::validation_error("Unknown price tier"));
    }
    Ok(())
}

fn map_tier_error(err: sqlx::Error) -> AppError {
    if let sqlx::Error::Protocol(message) = &err {
        return AppError::validation_error(message);
    }
    AppError::from(err)
}

pub async fn set_phone_tier(
    pool: &db::DbPool,
    phone: &str,
    tier: &str,
) -> Result<PhoneTier, AppError> {
    check_tier(tier)?;
    let phone = phone.trim();
    if phone.is_empty() {
        return Err(AppError::validation_error("Phone is required"));
    }
    db::customers::set_phone_tier(pool, phone, tier)
        .await
        .map_err(map_tier_error)
}

pub async fn list_customers(pool: &db::DbPool) -> Result<Vec<CustomerDto>, AppError> {
    Ok(db::customers::list_customers(pool).await?)
}

pub async fn set_user_tier(
    pool: &db::DbPool,
    id: Uuid,
    tier: &str,
) -> Result<CustomerDto, AppError> {
    check_tier(tier)?;
    db::customers::set_user_tier(pool, id, tier)
        .await
        .map_err(map_tier_error)?
        .ok_or_else(|| AppError::not_found("Customer not found"))
}

pub async fn list_applications(
    pool: &db::DbPool,
) -> Result<Vec<MerchantApplicationDto>, AppError> {
    let rows = db::customers::list_applications(pool).await?;
    let mut out = Vec::with_capacity(rows.len());
    for row in rows {
        let price_tier = db::customers::tier_for_phone(pool, &row.phone).await?;
        out.push(row.into_dto(price_tier));
    }
    Ok(out)
}

pub async fn reject_application(
    pool: &db::DbPool,
    id: Uuid,
    reason: &str,
) -> Result<MerchantApplicationDto, AppError> {
    let row = db::customers::reject_application(pool, id, reason)
        .await?
        .ok_or_else(|| AppError::not_found("Application not found"))?;
    let price_tier = db::customers::tier_for_phone(pool, &row.phone).await?;
    Ok(row.into_dto(price_tier))
}

