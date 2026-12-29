//! Customer profile, price tiers, and merchant applications.

use crate::adapters::http::auth::{CustomerSession, current_admin, current_user};
use crate::adapters::http::{PageQuery, normalize_page};
use crate::application::customers as customer_use_cases;
use crate::application::records::{CustomerDto, MerchantApplicationState, PhoneTier, UserRow};
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::{Path, Query, State};
use axum::http::HeaderMap;
use axum::routing::{get, patch, post};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/profile", get(profile).post(update_profile))
        .route("/tier", get(tier_by_phone))
        .route(
            "/merchant-application",
            get(my_merchant_application)
                .post(apply_merchant)
                .patch(update_merchant_store_name),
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
    #[serde(default, alias = "displayCurrency")]
    pub display_currency: Option<String>,
}

#[derive(Deserialize)]
pub struct UpdateMerchantStoreRequest {
    pub store_name: String,
}

#[derive(Deserialize)]
pub struct MerchantApplicationRequest {
    pub phone: String,
    #[serde(default)]
    pub full_name: String,
    pub store_name: String,
    #[serde(default)]
    pub business_type: String,
    #[serde(default)]
    pub city: String,
    #[serde(default)]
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

#[derive(Serialize)]
pub struct TierResponse {
    pub tier: String,
}

async fn list_tiers(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<PhoneTier>>, AppError> {
    current_admin(&state, &headers).await?;
    Ok(Json(customer_use_cases::list_tiers(&state).await?))
}

async fn set_phone_tier(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<PhoneTier>,
) -> Result<Json<PhoneTier>, AppError> {
    current_admin(&state, &headers).await?;
    let saved = customer_use_cases::set_phone_tier(&state, &body.phone, &body.tier).await?;
    Ok(Json(saved))
}

async fn my_merchant_application(
    State(state): State<AppState>,
    CustomerSession(user): CustomerSession,
) -> Result<Json<MerchantApplicationState>, AppError> {
    Ok(Json(
        customer_use_cases::my_merchant_application(&state, &user.phone).await?,
    ))
}

async fn update_merchant_store_name(
    State(state): State<AppState>,
    CustomerSession(user): CustomerSession,
    Json(body): Json<UpdateMerchantStoreRequest>,
) -> Result<Json<MerchantApplicationState>, AppError> {
    Ok(Json(
        customer_use_cases::update_merchant_store_name(&state, &user, &body.store_name).await?,
    ))
}

async fn apply_merchant(
    State(state): State<AppState>,
    CustomerSession(user): CustomerSession,
    Json(body): Json<MerchantApplicationRequest>,
) -> Result<Json<MerchantApplicationState>, AppError> {
    let saved = customer_use_cases::apply_merchant(
        &state,
        customer_use_cases::MerchantApplicationInput {
            phone: user.phone,
            full_name: if body.full_name.trim().is_empty() {
                user.full_name
            } else {
                body.full_name
            },
            store_name: body.store_name,
            business_type: body.business_type,
            city: body.city,
            expected_quantity: body.expected_quantity,
            whatsapp: body.whatsapp,
            note: body.note,
        },
    )
    .await?;
    Ok(Json(saved))
}

async fn list_applications(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<customer_use_cases::MerchantApplicationDto>>, AppError> {
    current_admin(&state, &headers).await?;
    Ok(Json(customer_use_cases::list_applications(&state).await?))
}

async fn reject_application(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<RejectApplicationRequest>,
) -> Result<Json<customer_use_cases::MerchantApplicationDto>, AppError> {
    current_admin(&state, &headers).await?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("Application not found"))?;
    let row = customer_use_cases::reject_application(&state, id, &body.reason).await?;
    Ok(Json(row))
}

async fn tier_by_phone(
    CustomerSession(user): CustomerSession,
) -> Result<Json<TierResponse>, AppError> {
    let tier = if user.price_tier.is_empty() {
        "retail".to_string()
    } else {
        user.price_tier
    };
    Ok(Json(TierResponse { tier }))
}

async fn list_customers(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(page): Query<PageQuery>,
) -> Result<Json<Vec<CustomerDto>>, AppError> {
    current_admin(&state, &headers).await?;
    let (limit, offset) = normalize_page(page.limit, page.offset);
    Ok(Json(
        customer_use_cases::list_customers(&state, limit, offset).await?,
    ))
}

async fn set_tier(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<TierRequest>,
) -> Result<Json<CustomerDto>, AppError> {
    current_admin(&state, &headers).await?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("Customer not found"))?;
    let row = customer_use_cases::set_user_tier(&state, id, &body.tier).await?;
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
    let updated = customer_use_cases::update_profile(
        &state,
        user.id,
        body.full_name.as_deref(),
        body.phone.as_deref(),
        body.display_currency.as_deref(),
    )
    .await?;
    Ok(Json(updated))
}
