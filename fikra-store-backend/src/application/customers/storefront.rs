//! Storefront customer use cases: price tier lookup, merchant application, profile.

use crate::domain::digits_only;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::customers::{NewApplication, PhoneTier};
use crate::infrastructure::db::identity::UserRow;
use uuid::Uuid;

pub async fn list_tiers(pool: &db::DbPool) -> Result<Vec<PhoneTier>, AppError> {
    Ok(db::customers::list_tiers(pool).await?)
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

    if let Some(existing) = db::customers::find_application_by_phone(pool, &phone).await?
        && existing.status == "approved"
    {
        return Err(AppError::conflict(
            "This merchant application is already approved",
        ));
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

pub async fn update_profile(
    pool: &db::DbPool,
    id: Uuid,
    full_name: Option<&str>,
    phone: Option<&str>,
    display_currency: Option<&str>,
) -> Result<UserRow, AppError> {
    let display_currency = match display_currency.map(str::trim).filter(|value| !value.is_empty()) {
        Some(value) if value == "USD" || value == "SYP" => Some(value),
        Some(_) => {
            return Err(AppError::validation_error(
                "Display currency must be USD or SYP",
            ));
        }
        None => None,
    };
    db::customers::update_profile(pool, id, full_name, phone, display_currency).await?;
    Ok(db::identity::load_user(pool, id).await?)
}
