//! Store branding: the store name, the logo and the store WhatsApp number.

use crate::adapters::http::auth::current_admin;
use crate::application::settings as settings_use_cases;
use crate::errors::AppError;
use crate::infrastructure::db::settings::{BrandingDto, BrandingInput};
use crate::state::AppState;
use axum::extract::State;
use axum::http::HeaderMap;
use axum::routing::{get, put};
use axum::{Json, Router};

pub fn router() -> Router<AppState> {
    Router::new().route("/", get(read_branding))
}

pub fn admin_router() -> Router<AppState> {
    Router::new().route("/", put(write_branding))
}

async fn read_branding(State(state): State<AppState>) -> Result<Json<BrandingDto>, AppError> {
    let pool = state.db()?;
    Ok(Json(settings_use_cases::read_branding(pool).await?))
}

async fn write_branding(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<BrandingInput>,
) -> Result<Json<BrandingDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let row = settings_use_cases::save_branding(
        pool,
        &body.store_name,
        body.logo_url,
        body.whatsapp,
    )
    .await?;
    Ok(Json(row))
}
