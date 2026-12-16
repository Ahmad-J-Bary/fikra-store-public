//! Marketer use cases: apply, sign in, admin screens, commissions.

use crate::domain::digits_only;
use crate::domain::marketers::{normalize_code, valid_code, valid_pct};
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::marketers::{
    DefaultsDto, MarketerAdminDetail, MarketerAdminRow, MarketerMe, NewMarketer,
};
use crate::infrastructure::security::{hash_secret, verify_secret};
use uuid::Uuid;

pub async fn default_rates(pool: &db::DbPool) -> Result<(f64, f64), AppError> {
    Ok(db::marketers::default_rates(pool).await?)
}

pub async fn account_taken(pool: &db::DbPool, email: &str, digits: &str) -> Result<bool, AppError> {
    Ok(db::marketers::account_taken(pool, email, digits).await?)
}

pub async fn apply_marketer(
    pool: &db::DbPool,
    full_name: &str,
    phone: &str,
    password: &str,
    instagram: &str,
    whatsapp: &str,
    note: &str,
) -> Result<(Uuid, MarketerMe), AppError> {
    let full_name = full_name.trim();
    if full_name.is_empty() {
        return Err(AppError::validation_error("Full name is required"));
    }
    let digits = digits_only(phone);
    if !(8..=15).contains(&digits.len()) {
        return Err(AppError::validation_error("Phone number is not valid"));
    }
    if password.len() < 8 {
        return Err(AppError::validation_error("Password must be at least 8 characters"));
    }
    let email = format!("{digits}@marketer.fikra.local");
    if db::marketers::account_taken(pool, &email, &digits).await? {
        return Err(AppError::validation_error(
            "A marketer account already exists for this phone number",
        ));
    }
    let (discount_pct, commission_pct) = db::marketers::default_rates(pool).await?;
    let password_hash = hash_secret(password).map_err(AppError::Internal)?;
    let id = Uuid::new_v4();
    db::marketers::insert_marketer(
        pool,
        &NewMarketer {
            id,
            email: &email,
            password_hash: &password_hash,
            full_name,
            phone: phone.trim(),
            instagram: instagram.trim(),
            whatsapp: whatsapp.trim(),
            note: note.trim(),
        },
        discount_pct,
        commission_pct,
    )
    .await?;
    let me = db::marketers::load_me(pool, id)
        .await?
        .ok_or_else(|| AppError::Forbidden("Marketer account required".into()))?;
    Ok((id, me))
}

pub async fn login_marketer(
    pool: &db::DbPool,
    phone: &str,
    password: &str,
) -> Result<(Uuid, MarketerMe), AppError> {
    let digits = digits_only(phone);
    if digits.is_empty() || password.is_empty() {
        return Err(AppError::Unauthorized("Wrong phone or password".into()));
    }
    let (id, hash) = db::marketers::find_marketer_login(pool, &digits)
        .await?
        .ok_or_else(|| AppError::Unauthorized("Wrong phone or password".into()))?;
    if !verify_secret(password, &hash) {
        return Err(AppError::Unauthorized("Wrong phone or password".into()));
    }
    let me = db::marketers::load_me(pool, id)
        .await?
        .ok_or_else(|| AppError::Forbidden("Marketer account required".into()))?;
    Ok((id, me))
}

pub async fn code_info(
    pool: &db::DbPool,
    code: &str,
) -> Result<db::marketers::CodeInfo, AppError> {
    let code = normalize_code(code);
    db::marketers::code_info(pool, &code)
        .await?
        .ok_or_else(|| AppError::coupon("Invalid discount code"))
}

pub async fn list_marketers(pool: &db::DbPool) -> Result<Vec<MarketerAdminRow>, AppError> {
    Ok(db::marketers::list_marketers(pool).await?)
}

pub async fn marketer_detail(
    pool: &db::DbPool,
    id: Uuid,
) -> Result<MarketerAdminDetail, AppError> {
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
        return Err(AppError::validation_error("Customer discount must be more than 0"));
    }
    let commission = valid_pct(commission_pct, "Commission")?;
    if !db::marketers::ensure_marketer(pool, id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    if db::marketers::code_taken(pool, &code, id).await? {
        return Err(AppError::validation_error("This code is already used by another marketer"));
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
        return Err(AppError::validation_error("Customer discount must be more than 0"));
    }
    let commission = valid_pct(commission_pct, "Commission")?;
    if !db::marketers::ensure_marketer(pool, id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    if db::marketers::code_taken(pool, &code, id).await? {
        return Err(AppError::validation_error("This code is already used by another marketer"));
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
