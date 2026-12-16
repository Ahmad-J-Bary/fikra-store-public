//! Customer profile, price tiers, and merchant applications.

use crate::adapters::http::auth::{current_admin, current_user};
use crate::domain::digits_only;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::customers::{
    CustomerDto, MerchantApplicationDto, MerchantApplicationState, NewApplication, PhoneTier,
};
use crate::infrastructure::db::identity::UserRow;
use crate::state::AppState;
use axum::extract::{Path, Query, State};
use axum::http::HeaderMap;
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/profile", get(profile).post(update_profile))
        .route("/tier", get(tier_by_phone))
        .route(
            "/merchant-application",
            get(my_merchant_application).post(apply_merchant),
        )
}

/// Admin screens that list customers and set their wholesale price tier.
pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_customers))
        .route("/:id/tier", post(set_tier))
        .route("/tiers", get(list_tiers).post(set_phone_tier))
        .route("/applications", get(list_applications))
        .route("/applications/:id/reject", post(reject_application))
}

#[derive(Deserialize)]
pub struct UpdateProfileRequest {
    pub full_name: Option<String>,
    pub phone: Option<String>,
}

#[derive(Deserialize)]
pub struct MerchantApplicationRequest {
    pub phone: String,
    #[serde(default)]
    pub full_name: String,
    pub store_name: String,
    pub business_type: String,
    pub city: String,
    pub expected_quantity: String,
    #[serde(default)]
    pub whatsapp: String,
    #[serde(default)]
    pub note: String,
}

#[derive(Deserialize, Default)]
pub struct RejectApplicationRequest {
    #[serde(default)]
    pub reason: String,
}

#[derive(Deserialize)]
pub struct TierRequest {
    pub tier: String,
}

#[derive(Deserialize)]
pub struct PhoneQuery {
    pub phone: String,
}

#[derive(Serialize)]
pub struct TierResponse {
    pub tier: String,
}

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

async fn list_tiers(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<PhoneTier>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(db::customers::list_tiers(pool).await?))
}

async fn set_phone_tier(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<PhoneTier>,
) -> Result<Json<PhoneTier>, AppError> {
    current_admin(&state, &headers).await?;
    check_tier(&body.tier)?;
    let phone = body.phone.trim();
    if phone.is_empty() {
        return Err(AppError::validation_error("Phone is required"));
    }
    let pool = state.db()?;
    let saved = db::customers::set_phone_tier(pool, phone, &body.tier)
        .await
        .map_err(map_tier_error)?;
    Ok(Json(saved))
}

async fn my_merchant_application(
    State(state): State<AppState>,
    Query(query): Query<PhoneQuery>,
) -> Result<Json<MerchantApplicationState>, AppError> {
    let pool = state.db()?;
    let phone = digits_only(&query.phone);
    let price_tier = db::customers::tier_for_phone(pool, &query.phone).await?;
    if phone.is_empty() {
        return Ok(Json(MerchantApplicationState {
            application: None,
            price_tier,
        }));
    }
    let row = db::customers::find_application_by_phone(pool, &phone).await?;
    Ok(Json(MerchantApplicationState {
        application: row.map(|row| row.into_dto(price_tier.clone())),
        price_tier,
    }))
}

async fn apply_merchant(
    State(state): State<AppState>,
    Json(body): Json<MerchantApplicationRequest>,
) -> Result<Json<MerchantApplicationState>, AppError> {
    let phone = digits_only(&body.phone);
    if !(8..=15).contains(&phone.len()) {
        return Err(AppError::validation_error("Phone number is not valid"));
    }
    let store_name = body.store_name.trim();
    if store_name.is_empty() {
        return Err(AppError::validation_error("Store name is required"));
    }
    let business_type = body.business_type.trim();
    if business_type.is_empty() {
        return Err(AppError::validation_error("Business type is required"));
    }
    let city = body.city.trim();
    if city.is_empty() {
        return Err(AppError::validation_error("City is required"));
    }
    let expected_quantity = body.expected_quantity.trim();
    if expected_quantity.is_empty() {
        return Err(AppError::validation_error("Expected quantity is required"));
    }
    let pool = state.db()?;
    let id = db::customers::upsert_application(
        pool,
        &NewApplication {
            phone: &phone,
            full_name: body.full_name.trim(),
            store_name,
            business_type,
            city,
            expected_quantity,
            whatsapp: body.whatsapp.trim(),
            note: body.note.trim(),
        },
    )
    .await?;
    let row = db::customers::fetch_application(pool, id)
        .await?
        .ok_or_else(|| AppError::not_found("Application not found"))?;
    let price_tier = db::customers::tier_for_phone(pool, &phone).await?;
    Ok(Json(MerchantApplicationState {
        application: Some(row.into_dto(price_tier.clone())),
        price_tier,
    }))
}

async fn list_applications(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<MerchantApplicationDto>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = db::customers::list_applications(pool).await?;
    let mut out = Vec::with_capacity(rows.len());
    for row in rows {
        let price_tier = db::customers::tier_for_phone(pool, &row.phone).await?;
        out.push(row.into_dto(price_tier));
    }
    Ok(Json(out))
}

async fn reject_application(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<RejectApplicationRequest>,
) -> Result<Json<MerchantApplicationDto>, AppError> {
    current_admin(&state, &headers).await?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("Application not found"))?;
    let pool = state.db()?;
    let row = db::customers::reject_application(pool, id, &body.reason)
        .await?
        .ok_or_else(|| AppError::not_found("Application not found"))?;
    let price_tier = db::customers::tier_for_phone(pool, &row.phone).await?;
    Ok(Json(row.into_dto(price_tier)))
}

async fn tier_by_phone(
    State(state): State<AppState>,
    Query(query): Query<PhoneQuery>,
) -> Result<Json<TierResponse>, AppError> {
    let pool = state.db()?;
    let tier = db::customers::tier_for_phone(pool, &query.phone).await?;
    Ok(Json(TierResponse { tier }))
}

async fn list_customers(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<CustomerDto>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(db::customers::list_customers(pool).await?))
}

async fn set_tier(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<TierRequest>,
) -> Result<Json<CustomerDto>, AppError> {
    current_admin(&state, &headers).await?;
    check_tier(&body.tier)?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("Customer not found"))?;
    let pool = state.db()?;
    let row = db::customers::set_user_tier(pool, id, &body.tier)
        .await
        .map_err(map_tier_error)?
        .ok_or_else(|| AppError::not_found("Customer not found"))?;
    Ok(Json(row))
}

async fn profile(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<UserRow>, AppError> {
    Ok(Json(current_user(&state, &headers).await?))
}

async fn update_profile(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<UpdateProfileRequest>,
) -> Result<Json<UserRow>, AppError> {
    let user = current_user(&state, &headers).await?;
    let pool = state.db()?;
    db::customers::update_profile(
        pool,
        user.id,
        body.full_name.as_deref(),
        body.phone.as_deref(),
    )
    .await?;
    Ok(Json(db::identity::load_user(pool, user.id).await?))
}
