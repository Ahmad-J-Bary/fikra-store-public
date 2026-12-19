//! Admin commands for marketer applications, rates, and commissions.

use crate::domain::marketers::{valid_code, valid_pct};
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::marketers::{DefaultsDto, MarketerAdminDetail, MarketerAdminRow};
use uuid::Uuid;

pub async fn list_marketers(pool: &db::DbPool) -> Result<Vec<MarketerAdminRow>, AppError> {
    Ok(db::marketers::list_marketers(pool).await?)
}

pub async fn marketer_detail(pool: &db::DbPool, id: Uuid) -> Result<MarketerAdminDetail, AppError> {
    db::marketers::marketer_detail(pool, id)
        .await?
        .ok_or_else(|| AppError::not_found("Marketer not found"))
}

pub async fn get_defaults(pool: &db::DbPool) -> Result<DefaultsDto, AppError> {
    let (discount_pct, commission_pct) = db::marketers::default_rates(pool).await?;
    Ok(DefaultsDto {
        customer_discount_pct: discount_pct,
        commission_pct,
    })
}

pub async fn save_defaults(
    pool: &db::DbPool,
    customer_discount_pct: f64,
    commission_pct: f64,
) -> Result<DefaultsDto, AppError> {
    let discount = valid_pct(customer_discount_pct, "Customer discount")?;
    let commission = valid_pct(commission_pct, "Commission")?;
    Ok(db::marketers::save_defaults(pool, discount, commission).await?)
}

pub async fn approve(
    pool: &db::DbPool,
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
    if !db::marketers::ensure_marketer(pool, id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    if db::marketers::code_taken(pool, &code, id).await? {
        return Err(AppError::validation_error(
            "This code is already used by another marketer",
        ));
    }
    db::marketers::approve(pool, id, &code, discount, commission).await?;
    Ok(())
}

pub async fn reject(pool: &db::DbPool, id: Uuid) -> Result<(), AppError> {
    if !db::marketers::reject(pool, id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    Ok(())
}

pub async fn set_status(pool: &db::DbPool, id: Uuid, status: &str) -> Result<(), AppError> {
    if status != "active" && status != "suspended" {
        return Err(AppError::validation_error("Unknown marketer status"));
    }
    if !db::marketers::set_status(pool, id, status).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    Ok(())
}

pub async fn update_marketer(
    pool: &db::DbPool,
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
    if !db::marketers::ensure_marketer(pool, id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    if db::marketers::code_taken(pool, &code, id).await? {
        return Err(AppError::validation_error(
            "This code is already used by another marketer",
        ));
    }
    db::marketers::update_rates(pool, id, &code, discount, commission).await?;
    Ok(())
}

pub async fn pay_commissions(
    pool: &db::DbPool,
    id: Uuid,
    orders: &[String],
) -> Result<u64, AppError> {
    if orders.is_empty() {
        return Err(AppError::validation_error("No orders selected"));
    }
    if !db::marketers::ensure_marketer(pool, id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    Ok(db::marketers::pay_commissions(pool, id, orders).await?)
}
