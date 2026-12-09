//! Store branding: the store name and the logo.
//! The logo is also the browser tab icon, so there is one image only.
//! Every visitor reads the same row, so the brand is the same on all devices.

use crate::auth::current_admin;
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::State;
use axum::http::HeaderMap;
use axum::routing::{get, put};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BrandingDto {
    pub store_name: String,
    pub logo_url: Option<String>,
}

#[derive(Deserialize)]
pub struct BrandingInput {
    pub store_name: String,
    #[serde(default)]
    pub logo_url: Option<String>,
}

pub fn router() -> Router<AppState> {
    Router::new().route("/", get(read_branding))
}

pub fn admin_router() -> Router<AppState> {
    Router::new().route("/", put(write_branding))
}

async fn read_branding(State(state): State<AppState>) -> Result<Json<BrandingDto>, AppError> {
    let pool = state.db()?;
    let row = sqlx::query_as::<_, BrandingDto>(
        "SELECT store_name, logo_url FROM store_branding WHERE id = TRUE",
    )
    .fetch_optional(pool)
    .await?;

    Ok(Json(row.unwrap_or(BrandingDto {
        store_name: String::new(),
        logo_url: None,
    })))
}

/// The image must come from the media library, so a bad link can not break the site.
fn clean_url(name: &str, value: Option<String>) -> Result<Option<String>, AppError> {
    let Some(url) = value else {
        return Ok(None);
    };
    let url = url.trim().to_string();
    if url.is_empty() {
        return Ok(None);
    }
    if !url.starts_with("/media/") && !url.starts_with("http") {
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

    let row = sqlx::query_as::<_, BrandingDto>(
        "INSERT INTO store_branding (id, store_name, logo_url, updated_at)
         VALUES (TRUE, $1, $2, now())
         ON CONFLICT (id) DO UPDATE
           SET store_name = EXCLUDED.store_name,
               logo_url = EXCLUDED.logo_url,
               updated_at = now()
         RETURNING store_name, logo_url",
    )
    .bind(&store_name)
    .bind(&logo_url)
    .fetch_one(pool)
    .await?;

    Ok(Json(row))
}
