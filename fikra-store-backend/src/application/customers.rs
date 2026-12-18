//! Customer use cases: tiers, merchant applications, profiles.

use crate::domain::digits_only;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::customers::{
    CustomerDto, NewApplication, PhoneTier,
};
use crate::infrastructure::db::identity::UserRow;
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

pub async fn list_tiers(pool: &db::DbPool) -> Result<Vec<PhoneTier>, AppError> {
    Ok(db::customers::list_tiers(pool).await?)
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

pub async fn tier_for_phone(pool: &db::DbPool, phone: &str) -> Result<String, AppError> {
    Ok(db::customers::tier_for_phone(pool, phone).await?)
}

pub async fn my_merchant_application(
    pool: &db::DbPool,
    phone: &str,
) -> Result<db::customers::MerchantApplicationState, AppError> {
    let phone_digits = digits_only(phone);
    let price_tier = db::customers::tier_for_phone(pool, phone).await?;
    if phone_digits.is_empty() {
        return Ok(db::customers::MerchantApplicationState {
            application: None,
            price_tier,
        });
    }
    let row = db::customers::find_application_by_phone(pool, &phone_digits).await?;
    Ok(db::customers::MerchantApplicationState {
        application: row.map(|row| row.into_dto(price_tier.clone())),
        price_tier,
    })
}

pub struct MerchantApplicationInput {
    pub phone: String,
    pub full_name: String,
    pub store_name: String,
    pub business_type: String,
    pub city: String,
    pub expected_quantity: String,
    pub whatsapp: String,
    pub note: String,
}

pub async fn apply_merchant(
    pool: &db::DbPool,
    input: MerchantApplicationInput,
) -> Result<db::customers::MerchantApplicationState, AppError> {
    let phone = digits_only(&input.phone);
    if !(8..=15).contains(&phone.len()) {
        return Err(AppError::validation_error("Phone number is not valid"));
    }
    let store_name = input.store_name.trim();
    if store_name.is_empty() {
        return Err(AppError::validation_error("Store name is required"));
    }
    let business_type = input.business_type.trim();
    if business_type.is_empty() {
        return Err(AppError::validation_error("Business type is required"));
    }
    let city = input.city.trim();
    if city.is_empty() {
        return Err(AppError::validation_error("City is required"));
    }
    let expected_quantity = input.expected_quantity.trim();
    if expected_quantity.is_empty() {
        return Err(AppError::validation_error("Expected quantity is required"));
    }

    let id = db::customers::upsert_application(
        pool,
        &NewApplication {
            phone: &phone,
            full_name: input.full_name.trim(),
            store_name,
            business_type,
            city,
            expected_quantity,
            whatsapp: input.whatsapp.trim(),
            note: input.note.trim(),
        },
    )
    .await?;
    let row = db::customers::fetch_application(pool, id)
        .await?
        .ok_or_else(|| AppError::not_found("Application not found"))?;
    let price_tier = db::customers::tier_for_phone(pool, &phone).await?;
    Ok(db::customers::MerchantApplicationState {
        application: Some(row.into_dto(price_tier.clone())),
        price_tier,
    })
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

pub async fn update_profile(
    pool: &db::DbPool,
    id: Uuid,
    full_name: Option<&str>,
    phone: Option<&str>,
) -> Result<UserRow, AppError> {
    db::customers::update_profile(pool, id, full_name, phone).await?;
    Ok(db::identity::load_user(pool, id).await?)
}

// Re-export for adapter convenience.
pub use crate::infrastructure::db::customers::{MerchantApplicationDto, MerchantApplicationState};
