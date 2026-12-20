//! Stored USD sell rate. The shop reads the last saved value.

use crate::adapters::http::auth::current_admin;
use crate::application::rate as rate_use_cases;
use crate::errors::AppError;
use crate::infrastructure::db::rate::RateDto;
use crate::state::AppState;
use axum::extract::State;
use axum::http::HeaderMap;
use axum::routing::{get, post, put};
use axum::{Json, Router};
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RateWrite {
    pub mode: String,
    #[serde(default)]
    pub usd_to_syp: Option<f64>,
}

pub fn router() -> Router<AppState> {
    Router::new().route("/", get(read_rate))
}

pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", put(write_rate))
        .route("/refresh", post(refresh_rate))
}

async fn read_rate(State(state): State<AppState>) -> Result<Json<RateDto>, AppError> {
    let pool = state.db()?;
    Ok(Json(rate_use_cases::read_rate(pool).await?))
}

async fn write_rate(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<RateWrite>,
) -> Result<Json<RateDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    match body.mode.as_str() {
        "manual" => {
            let rate = body
                .usd_to_syp
                .ok_or_else(|| AppError::validation_error("Manual exchange rate is required"))?;
            Ok(Json(rate_use_cases::save_manual_rate(pool, rate).await?))
        }
        "live" => Ok(Json(rate_use_cases::refresh_from_source(pool).await?)),
        _ => Err(AppError::validation_error(
            "Rate mode must be live or manual",
        )),
    }
}

async fn refresh_rate(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<RateDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(rate_use_cases::refresh_from_source(pool).await?))
}
