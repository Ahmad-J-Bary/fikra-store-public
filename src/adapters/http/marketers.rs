//! Marketers: apply, sign in, read the code and commission, and admin screens.

use crate::adapters::http::auth::{
    create_session, current_admin, current_user, session_cookie,
};
use crate::domain::digits_only;
use crate::domain::marketers::{normalize_code, valid_code, valid_pct};
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::marketers::{
    DefaultsDto, MarketerAdminDetail, MarketerAdminRow, MarketerMe, NewMarketer,
};
use crate::infrastructure::security::{hash_secret, verify_secret};
use crate::state::AppState;
use axum::extract::{Path, State};
use axum::http::{header, HeaderMap};
use axum::response::IntoResponse;
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::Deserialize;
use serde_json::{json, Value};
use uuid::Uuid;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/apply", post(apply))
        .route("/login", post(login))
        .route("/code/:code", get(code_info))
        .route("/me", get(me))
}

pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_marketers))
        .route("/defaults", get(get_defaults).put(save_defaults))
        .route("/:id/approve", post(approve))
        .route("/:id/reject", post(reject))
        .route("/:id/status", post(set_status))
        .route("/:id/commissions/pay", post(pay_commissions))
        .route("/:id", get(marketer_detail).put(update_marketer))
}

#[derive(Deserialize)]
pub struct ApplyRequest {
    pub full_name: String,
    pub phone: String,
    pub password: String,
    #[serde(default)]
    pub instagram: String,
    #[serde(default)]
    pub whatsapp: String,
    #[serde(default)]
    pub note: String,
}

#[derive(Deserialize)]
pub struct LoginRequest {
    pub phone: String,
    pub password: String,
}

#[derive(Deserialize)]
pub struct RatesRequest {
    pub code: String,
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
}

#[derive(Deserialize)]
pub struct StatusRequest {
    pub status: String,
}

#[derive(Deserialize)]
pub struct DefaultsInput {
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
}

#[derive(Deserialize)]
pub struct PayRequest {
    pub orders: Vec<String>,
}

fn parse_id(raw: &str) -> Result<Uuid, AppError> {
    Uuid::parse_str(raw).map_err(|_| AppError::not_found("Marketer not found"))
}

async fn apply(
    State(state): State<AppState>,
    Json(body): Json<ApplyRequest>,
) -> Result<impl IntoResponse, AppError> {
    let full_name = body.full_name.trim();
    if full_name.is_empty() {
        return Err(AppError::validation_error("Full name is required"));
    }
    let digits = digits_only(&body.phone);
    if !(8..=15).contains(&digits.len()) {
        return Err(AppError::validation_error("Phone number is not valid"));
    }
    if body.password.len() < 8 {
        return Err(AppError::validation_error("Password must be at least 8 characters"));
    }
    let pool = state.db()?;
    let email = format!("{digits}@marketer.fikra.local");
    if db::marketers::account_taken(pool, &email, &digits).await? {
        return Err(AppError::validation_error(
            "A marketer account already exists for this phone number",
        ));
    }
    let (discount_pct, commission_pct) = db::marketers::default_rates(pool).await?;
    let password_hash = hash_secret(&body.password).map_err(AppError::Internal)?;
    let id = Uuid::new_v4();
    db::marketers::insert_marketer(
        pool,
        &NewMarketer {
            id,
            email: &email,
            password_hash: &password_hash,
            full_name,
            phone: body.phone.trim(),
            instagram: body.instagram.trim(),
            whatsapp: body.whatsapp.trim(),
            note: body.note.trim(),
        },
        discount_pct,
        commission_pct,
    )
    .await?;
    let token = create_session(&state, id).await?;
    let me = load_me_or_forbidden(&state, id).await?;
    Ok(([(header::SET_COOKIE, session_cookie(&token))], Json(me)))
}

async fn load_me_or_forbidden(state: &AppState, id: Uuid) -> Result<MarketerMe, AppError> {
    let pool = state.db()?;
    db::marketers::load_me(pool, id)
        .await?
        .ok_or_else(|| AppError::Forbidden("Marketer account required".into()))
}

async fn login(
    State(state): State<AppState>,
    Json(body): Json<LoginRequest>,
) -> Result<impl IntoResponse, AppError> {
    let digits = digits_only(&body.phone);
    if digits.is_empty() || body.password.is_empty() {
        return Err(AppError::Unauthorized("Wrong phone or password".into()));
    }
    let pool = state.db()?;
    let (id, hash) = db::marketers::find_marketer_login(pool, &digits)
        .await?
        .ok_or_else(|| AppError::Unauthorized("Wrong phone or password".into()))?;
    if !verify_secret(&body.password, &hash) {
        return Err(AppError::Unauthorized("Wrong phone or password".into()));
    }
    let token = create_session(&state, id).await?;
    let me = load_me_or_forbidden(&state, id).await?;
    Ok(([(header::SET_COOKIE, session_cookie(&token))], Json(me)))
}

async fn me(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<MarketerMe>, AppError> {
    let user = current_user(&state, &headers).await?;
    if user.role != "marketer" {
        return Err(AppError::Forbidden("Marketer account required".into()));
    }
    Ok(Json(load_me_or_forbidden(&state, user.id).await?))
}

async fn code_info(
    State(state): State<AppState>,
    Path(code): Path<String>,
) -> Result<Json<db::marketers::CodeInfo>, AppError> {
    let code = normalize_code(&code);
    let pool = state.db()?;
    let info = db::marketers::code_info(pool, &code)
        .await?
        .ok_or_else(|| AppError::coupon("Invalid discount code"))?;
    Ok(Json(info))
}

async fn list_marketers(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<MarketerAdminRow>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(db::marketers::list_marketers(pool).await?))
}

async fn marketer_detail(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<MarketerAdminDetail>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    let pool = state.db()?;
    db::marketers::marketer_detail(pool, id)
        .await?
        .map(Json)
        .ok_or_else(|| AppError::not_found("Marketer not found"))
}

async fn get_defaults(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<DefaultsDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let (discount_pct, commission_pct) = db::marketers::default_rates(pool).await?;
    Ok(Json(DefaultsDto {
        customer_discount_pct: discount_pct,
        commission_pct,
    }))
}

async fn save_defaults(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<DefaultsInput>,
) -> Result<Json<DefaultsDto>, AppError> {
    current_admin(&state, &headers).await?;
    let discount = valid_pct(body.customer_discount_pct, "Customer discount")?;
    let commission = valid_pct(body.commission_pct, "Commission")?;
    let pool = state.db()?;
    Ok(Json(db::marketers::save_defaults(pool, discount, commission).await?))
}

async fn approve(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<RatesRequest>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    let code = valid_code(&body.code)?;
    let discount = valid_pct(body.customer_discount_pct, "Customer discount")?;
    if discount <= 0.0 {
        return Err(AppError::validation_error("Customer discount must be more than 0"));
    }
    let commission = valid_pct(body.commission_pct, "Commission")?;
    let pool = state.db()?;
    if !db::marketers::ensure_marketer(pool, id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    if db::marketers::code_taken(pool, &code, id).await? {
        return Err(AppError::validation_error("This code is already used by another marketer"));
    }
    db::marketers::approve(pool, id, &code, discount, commission).await?;
    Ok(Json(json!({ "success": true })))
}

async fn reject(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    let pool = state.db()?;
    if !db::marketers::reject(pool, id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    Ok(Json(json!({ "success": true })))
}

async fn set_status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<StatusRequest>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    if body.status != "active" && body.status != "suspended" {
        return Err(AppError::validation_error("Unknown marketer status"));
    }
    let id = parse_id(&id)?;
    let pool = state.db()?;
    if !db::marketers::set_status(pool, id, &body.status).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    Ok(Json(json!({ "success": true })))
}

async fn update_marketer(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<RatesRequest>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    let code = valid_code(&body.code)?;
    let discount = valid_pct(body.customer_discount_pct, "Customer discount")?;
    if discount <= 0.0 {
        return Err(AppError::validation_error("Customer discount must be more than 0"));
    }
    let commission = valid_pct(body.commission_pct, "Commission")?;
    let pool = state.db()?;
    if !db::marketers::ensure_marketer(pool, id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    if db::marketers::code_taken(pool, &code, id).await? {
        return Err(AppError::validation_error("This code is already used by another marketer"));
    }
    db::marketers::update_rates(pool, id, &code, discount, commission).await?;
    Ok(Json(json!({ "success": true })))
}

async fn pay_commissions(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<PayRequest>,
) -> Result<Json<Value>, AppError> {
    current_admin(&state, &headers).await?;
    let id = parse_id(&id)?;
    if body.orders.is_empty() {
        return Err(AppError::validation_error("No orders selected"));
    }
    let pool = state.db()?;
    if !db::marketers::ensure_marketer(pool, id).await? {
        return Err(AppError::not_found("Marketer not found"));
    }
    let updated = db::marketers::pay_commissions(pool, id, &body.orders).await?;
    Ok(Json(json!({ "success": true, "updated": updated })))
}
