//! Admin commands for marketer applications, rates, and commissions.

use crate::application::records::{
    DefaultsDto, MarketerAdminDetail, MarketerAdminRow, MarketerRates,
};
use crate::domain::marketers::{valid_code, valid_pct};
use crate::errors::AppError;
use crate::state::AppState;
use chrono::{DateTime, NaiveDateTime, TimeZone, Utc};
use uuid::Uuid;

pub struct RatesInput<'a> {
    pub code: &'a str,
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
    pub personal_discount_pct: f64,
    pub personal_discount_enabled: bool,
    pub code_active: bool,
    pub code_starts_at: Option<&'a str>,
    pub code_ends_at: Option<&'a str>,
}

fn parse_optional_time(raw: Option<&str>) -> Result<Option<DateTime<Utc>>, AppError> {
    let Some(raw) = raw.map(str::trim).filter(|value| !value.is_empty()) else {
        return Ok(None);
    };
    if let Ok(parsed) = DateTime::parse_from_rfc3339(raw) {
        return Ok(Some(parsed.with_timezone(&Utc)));
    }
    if let Ok(naive) = NaiveDateTime::parse_from_str(raw, "%Y-%m-%dT%H:%M") {
        return Ok(Some(Utc.from_utc_datetime(&naive)));
    }
    if let Ok(naive) = NaiveDateTime::parse_from_str(raw, "%Y-%m-%dT%H:%M:%S") {
        return Ok(Some(Utc.from_utc_datetime(&naive)));
    }
    Err(AppError::validation_error("Code date is not valid"))
}

fn checked_rates(input: RatesInput<'_>) -> Result<MarketerRates, AppError> {
    let code = valid_code(input.code)?;
    let discount = valid_pct(input.customer_discount_pct, "Customer discount")?;
    if discount <= 0.0 {
        return Err(AppError::validation_error(
            "Customer discount must be more than 0",
        ));
    }
    let commission = valid_pct(input.commission_pct, "Commission")?;
    let personal = valid_pct(input.personal_discount_pct, "Personal discount")?;
    let starts = parse_optional_time(input.code_starts_at)?;
    let ends = parse_optional_time(input.code_ends_at)?;
    if let (Some(start), Some(end)) = (starts, ends)
        && end < start
    {
        return Err(AppError::validation_error(
            "Code end date must be after the start date",
        ));
    }
    Ok(MarketerRates {
        code,
        customer_discount_pct: discount,
        commission_pct: commission,
        personal_discount_pct: personal,
        personal_discount_enabled: input.personal_discount_enabled,
        code_active: input.code_active,
        code_starts_at: starts,
        code_ends_at: ends,
    })
}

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

pub async fn approve(state: &AppState, id: Uuid, input: RatesInput<'_>) -> Result<(), AppError> {
    let rates = checked_rates(input)?;
    if !state.store.ensure_marketer(id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    if state.store.marketer_code_taken(&rates.code, id).await? {
        return Err(AppError::validation_error(
            "This code is already used by another marketer",
        ));
    }
    state.store.approve_marketer(id, &rates).await?;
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
    input: RatesInput<'_>,
) -> Result<(), AppError> {
    let rates = checked_rates(input)?;
    if !state.store.ensure_marketer(id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    if state.store.marketer_code_taken(&rates.code, id).await? {
        return Err(AppError::validation_error(
            "This code is already used by another marketer",
        ));
    }
    state.store.update_marketer_rates(id, &rates).await?;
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
