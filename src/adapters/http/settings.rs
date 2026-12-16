//! Store branding: the store name, the logo and the store WhatsApp number.

use crate::adapters::http::auth::current_admin;
use crate::domain::settings::{normalize_phone, valid_media_url};
use crate::errors::AppError;
use crate::infrastructure::db;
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
    Ok(Json(db::settings::read_branding(pool).await?))
}

/// The logo must come from the media library, so a bad link cannot break the site.
fn clean_url(name: &str, value: Option<String>) -> Result<Option<String>, AppError> {
    let Some(url) = value else {
        return Ok(None);
    };
    let url = url.trim().to_string();
    if url.is_empty() {
        return Ok(None);
    }
    if !valid_media_url(&url) {
        return Err(AppError::validation_error(&format!(
            "{name} must come from the media library"
        )));
    }
    Ok(Some(url))
}

async fn write_branding(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<BrandingInput>,
) -> Result<Json<BrandingDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;

    let store_name = body.store_name.trim().to_string();
    if store_name.is_empty() {
        return Err(AppError::validation_error("Store name is required"));
    }
    let logo_url = clean_url("Logo", body.logo_url)?;

    let saved = db::settings::saved_whatsapp(pool).await?;
    let whatsapp = match body.whatsapp {
        Some(raw) => normalize_phone(&raw),
        None => saved.unwrap_or_default(),
    };
    if !whatsapp.is_empty() && !(8..=15).contains(&whatsapp.len()) {
        return Err(AppError::validation_error("WhatsApp number is not valid"));
    }

    let row = db::settings::save_branding(pool, &store_name, logo_url.as_deref(), &whatsapp).await?;
    Ok(Json(row))
}
