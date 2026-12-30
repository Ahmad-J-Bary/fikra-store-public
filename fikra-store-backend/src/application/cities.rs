//! Delivery cities: the storefront lists the visible ones, the admin edits them.

use crate::application::records::DeliveryCityDto;
use crate::errors::AppError;
use crate::state::AppState;
use uuid::Uuid;

pub async fn list_cities(
    state: &AppState,
    active_only: bool,
) -> Result<Vec<DeliveryCityDto>, AppError> {
    state.store.list_delivery_cities(active_only).await
}

pub async fn save_city(
    state: &AppState,
    id: Option<Uuid>,
    name: &str,
    shipping_usd: f64,
    active: bool,
) -> Result<DeliveryCityDto, AppError> {
    let name = name.trim();
    if name.is_empty() {
        return Err(AppError::validation_field(
            "name",
            "City name is required",
            "اسم المدينة مطلوب",
        ));
    }
    if name.chars().count() > 80 {
        return Err(AppError::validation_error("City name is too long"));
    }
    if !shipping_usd.is_finite() || shipping_usd < 0.0 {
        return Err(AppError::validation_field(
            "shipping_usd",
            "Shipping fee must be zero or more",
            "رسوم الشحن يجب أن تكون صفراً أو أكثر",
        ));
    }
    let shipping_usd = (shipping_usd * 100.0).round() / 100.0;
    state
        .store
        .save_delivery_city(id, name, shipping_usd, active)
        .await
}

pub async fn delete_city(state: &AppState, id: Uuid) -> Result<(), AppError> {
    if state.store.delete_delivery_city(id).await? {
        Ok(())
    } else {
        Err(AppError::not_found("City not found"))
    }
}
