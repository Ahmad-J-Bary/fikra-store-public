//! Public homepage payload and admin banner writes.

use crate::adapters::http::auth::current_admin;
use crate::application::home as home_use_cases;
use crate::errors::AppError;
use crate::infrastructure::db::home::{ActiveInput, BannerWrite, HomeSectionsDto, ReorderInput};
use crate::state::AppState;
use axum::extract::{Path, State};
use axum::http::HeaderMap;
use axum::routing::{get, post, put};
use axum::{Json, Router};

pub fn router() -> Router<AppState> {
    Router::new().route("/", get(read_public))
}

pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(read_admin))
        .route("/sections", put(write_sections))
}

pub fn admin_banners_router() -> Router<AppState> {
    Router::new()
        .route("/", post(create_banner))
        .route("/reorder", put(reorder_banners))
        .route("/:id", put(update_banner).delete(delete_banner))
        .route("/:id/active", put(set_banner_active))
}

async fn read_public(
    State(state): State<AppState>,
) -> Result<Json<crate::infrastructure::db::home::HomePayloadDto>, AppError> {
    let pool = state.db()?;
    Ok(Json(home_use_cases::read_public(pool).await?))
}

async fn read_admin(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<crate::infrastructure::db::home::HomePayloadDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(home_use_cases::read_admin(pool).await?))
}

async fn write_sections(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<HomeSectionsDto>,
) -> Result<Json<crate::infrastructure::db::home::HomePayloadDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(home_use_cases::save_sections(pool, body).await?))
}

async fn create_banner(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<BannerWrite>,
) -> Result<Json<crate::infrastructure::db::home::BannerDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(home_use_cases::create_banner(pool, body).await?))
}

async fn update_banner(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<BannerWrite>,
) -> Result<Json<crate::infrastructure::db::home::BannerDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(home_use_cases::update_banner(pool, &id, body).await?))
}

async fn delete_banner(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<serde_json::Value>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    home_use_cases::delete_banner(pool, &id).await?;
    Ok(Json(serde_json::json!({ "success": true })))
}

async fn set_banner_active(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<ActiveInput>,
) -> Result<Json<crate::infrastructure::db::home::BannerDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(
        home_use_cases::set_active(pool, &id, body.active).await?,
    ))
}

async fn reorder_banners(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<ReorderInput>,
) -> Result<Json<crate::infrastructure::db::home::HomePayloadDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(home_use_cases::reorder(pool, body.ids).await?))
}
