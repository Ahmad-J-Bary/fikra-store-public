//! Admin commands for marketer applications, rates, and commissions.

use crate::application::records::{DefaultsDto, MarketerAdminDetail, MarketerAdminRow};
use crate::domain::marketers::{valid_code, valid_pct};
use crate::errors::AppError;
use crate::state::AppState;
use uuid::Uuid;

pub async fn list_marketers(
    state: &AppState,
    limit: i64,
    offset: i64,
) -> Result<Vec<MarketerAdminRow>, AppError> {
    state.store.list_marketers(limit, offset).await
}

pub async fn marketer_detail(state: &AppState, id: Uuid) -> Result<MarketerAdminDetail, AppError> {
    state
        .store
        .marketer_detail(id)
        .await?
        .ok_or_else(|| AppError::not_found("Marketer not found"))
}

pub async fn get_defaults(state: &AppState) -> Result<DefaultsDto, AppError> {
    let (discount_pct, commission_pct) = state.store.default_rates().await?;
    Ok(DefaultsDto {
        customer_discount_pct: discount_pct,
        commission_pct,
    })
}

pub async fn save_defaults(
    state: &AppState,
    customer_discount_pct: f64,
    commission_pct: f64,
) -> Result<DefaultsDto, AppError> {
    let discount = valid_pct(customer_discount_pct, "Customer discount")?;
    let commission = valid_pct(commission_pct, "Commission")?;
    state
        .store
        .save_marketer_defaults(discount, commission)
        .await
}

pub async fn approve(
    state: &AppState,
    id: Uuid,
    code: &str,
    customer_discount_pct: f64,
    commission_pct: f64,
) -> Result<(), AppError> {
    let code = valid_code(code)?;
    let discount = valid_pct(customer_discount_pct, "Customer discount")?;
    if discount <= 0.0 {
        return Err(AppError::validation_error(
            "Customer discount must be more than 0",
        ));
    }
    let commission = valid_pct(commission_pct, "Commission")?;
    if !state.store.ensure_marketer(id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    if state.store.marketer_code_taken(&code, id).await? {
        return Err(AppError::validation_error(
            "This code is already used by another marketer",
        ));
    }
    state
        .store
        .approve_marketer(id, &code, discount, commission)
        .await?;
    Ok(())
}

pub async fn reject(state: &AppState, id: Uuid) -> Result<(), AppError> {
    if !state.store.reject_marketer(id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    Ok(())
}

pub async fn set_status(state: &AppState, id: Uuid, status: &str) -> Result<(), AppError> {
    if status != "active" && status != "suspended" {
        return Err(AppError::validation_error("Unknown marketer status"));
    }
    if !state.store.set_marketer_status(id, status).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    Ok(())
}

pub async fn update_marketer(
    state: &AppState,
    id: Uuid,
    code: &str,
    customer_discount_pct: f64,
    commission_pct: f64,
) -> Result<(), AppError> {
    let code = valid_code(code)?;
    let discount = valid_pct(customer_discount_pct, "Customer discount")?;
    if discount <= 0.0 {
        return Err(AppError::validation_error(
            "Customer discount must be more than 0",
        ));
    }
    let commission = valid_pct(commission_pct, "Commission")?;
    if !state.store.ensure_marketer(id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    if state.store.marketer_code_taken(&code, id).await? {
        return Err(AppError::validation_error(
            "This code is already used by another marketer",
        ));
    }
    state
        .store
        .update_marketer_rates(id, &code, discount, commission)
        .await?;
    Ok(())
}

pub async fn pay_commissions(
    state: &AppState,
    id: Uuid,
    orders: &[String],
) -> Result<u64, AppError> {
    if orders.is_empty() {
        return Err(AppError::validation_error("No orders selected"));
    }
    if !state.store.ensure_marketer(id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    state.store.pay_commissions(id, orders).await
}
