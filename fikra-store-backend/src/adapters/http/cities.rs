//! Delivery cities: public list for the cart and admin CRUD.

use crate::adapters::http::auth::current_admin;
use crate::application::cities as city_use_cases;
use crate::application::records::DeliveryCityDto;
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::{Path, State};
use axum::http::HeaderMap;
use axum::routing::{get, put};
use axum::{Json, Router};
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub struct CityWrite {
    pub name: String,
    #[serde(default)]
    pub shipping_usd: f64,
    #[serde(default = "default_active")]
    pub active: bool,
}

fn default_active() -> bool {
    true
}

pub fn router() -> Router<AppState> {
    Router::new().route("/", get(list_public))
}

pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_all).post(create_city))
        .route("/:id", put(update_city).delete(delete_city))
}

async fn list_public(
    State(state): State<AppState>,
) -> Result<Json<Vec<DeliveryCityDto>>, AppError> {
    Ok(Json(city_use_cases::list_cities(&state, true).await?))
}

async fn list_all(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<DeliveryCityDto>>, AppError> {
    current_admin(&state, &headers).await?;
    Ok(Json(city_use_cases::list_cities(&state, false).await?))
}

async fn create_city(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<CityWrite>,
) -> Result<Json<DeliveryCityDto>, AppError> {
    current_admin(&state, &headers).await?;
    Ok(Json(
        city_use_cases::save_city(&state, None, &body.name, body.shipping_usd, body.active).await?,
    ))
}

async fn update_city(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<CityWrite>,
) -> Result<Json<DeliveryCityDto>, AppError> {
    current_admin(&state, &headers).await?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("City not found"))?;
    Ok(Json(
        city_use_cases::save_city(&state, Some(id), &body.name, body.shipping_usd, body.active)
            .await?,
    ))
}

async fn delete_city(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<DeliveryCityDto>, AppError> {
    current_admin(&state, &headers).await?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("City not found"))?;
    city_use_cases::delete_city(&state, id).await?;
    Ok(Json(DeliveryCityDto {
        id: id.to_string(),
        name: String::new(),
        shipping_usd: 0.0,
        active: false,
        sort_order: 0,
    }))
}
