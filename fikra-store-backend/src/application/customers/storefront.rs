//! Storefront customer use cases: price tier lookup, merchant application, profile.

use crate::application::records::{MerchantApplicationState, NewApplication, PhoneTier, UserRow};
use crate::domain::digits_only;
use crate::errors::AppError;
use crate::state::AppState;
use uuid::Uuid;

pub async fn list_tiers(state: &AppState) -> Result<Vec<PhoneTier>, AppError> {
    state.store.list_tiers().await
}

pub async fn tier_for_phone(state: &AppState, phone: &str) -> Result<String, AppError> {
    state.store.tier_for_phone(phone).await
}

pub async fn my_merchant_application(
    state: &AppState,
    phone: &str,
) -> Result<MerchantApplicationState, AppError> {
    let phone_digits = digits_only(phone);
    let price_tier = state.store.tier_for_phone(phone).await?;
    if phone_digits.is_empty() {
        return Ok(MerchantApplicationState {
            application: None,
            price_tier,
        });
    }
    let row = state.store.find_application_by_phone(&phone_digits).await?;
    Ok(MerchantApplicationState {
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
    state: &AppState,
    input: MerchantApplicationInput,
) -> Result<MerchantApplicationState, AppError> {
    let phone = digits_only(&input.phone);
    if !(8..=15).contains(&phone.len()) {
        return Err(AppError::validation_error("Phone number is not valid"));
    }
    let store_name = input.store_name.trim();
    if store_name.is_empty() {
        return Err(AppError::validation_error("Store name is required"));
    }
    let business_type = input.business_type.trim();
    let city = input.city.trim();
    let expected_quantity = input.expected_quantity.trim();

    if state.store.marketer_phone_taken(&phone).await? {
        return Err(AppError::Forbidden(
            "This phone already belongs to a marketer account".into(),
        ));
    }
    if let Some(existing) = state.store.find_application_by_phone(&phone).await?
        && existing.status == "approved"
    {
        return Err(AppError::conflict(
            "This merchant application is already approved",
        ));
    }

    let id = state
        .store
        .upsert_application(&NewApplication {
            phone: &phone,
            full_name: input.full_name.trim(),
            store_name,
            business_type,
            city,
            expected_quantity,
            whatsapp: input.whatsapp.trim(),
            note: input.note.trim(),
        })
        .await?;
    let row = state
        .store
        .fetch_application(id)
        .await?
        .ok_or_else(|| AppError::not_found("Application not found"))?;
    let price_tier = state.store.tier_for_phone(&phone).await?;
    Ok(MerchantApplicationState {
        application: Some(row.into_dto(price_tier.clone())),
        price_tier,
    })
}

pub async fn update_merchant_store_name(
    state: &AppState,
    user: &UserRow,
    store_name: &str,
) -> Result<MerchantApplicationState, AppError> {
    let tier = state.store.tier_for_phone(&user.phone).await?;
    if tier != "half" && tier != "wholesale" {
        return Err(AppError::Forbidden(
            "Merchant account required to edit the store name".into(),
        ));
    }
    let store_name = store_name.trim();
    if store_name.is_empty() {
        return Err(AppError::validation_error("Store name is required"));
    }
    state
        .store
        .update_application_store_name(&user.phone, &user.full_name, store_name)
        .await?;
    my_merchant_application(state, &user.phone).await
}

pub async fn update_profile(
    state: &AppState,
    id: Uuid,
    full_name: Option<&str>,
    phone: Option<&str>,
    display_currency: Option<&str>,
) -> Result<UserRow, AppError> {
    let display_currency = match display_currency
        .map(str::trim)
        .filter(|value| !value.is_empty())
    {
        Some(value) if value == "USD" || value == "SYP" => Some(value),
        Some(_) => {
            return Err(AppError::validation_error(
                "Display currency must be USD or SYP",
            ));
        }
        None => None,
    };
    state
        .store
        .update_profile(id, full_name, phone, display_currency)
        .await?;
    state.store.load_user(id).await
}
