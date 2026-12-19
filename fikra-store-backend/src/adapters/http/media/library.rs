//! List the media library and delete a file that no product uses.

use crate::adapters::http::auth::current_admin;
use crate::application::media as media_use_cases;
use crate::errors::AppError;
use crate::infrastructure::db::media::{MediaListResponse, UploadResponse};
use crate::state::AppState;
use axum::Json;
use axum::extract::{Path, State};
use axum::http::HeaderMap;
use uuid::Uuid;

pub(super) async fn list_media(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<MediaListResponse>, AppError> {
    current_admin(&state, &headers).await?;
    Ok(Json(media_use_cases::list_media(&state).await?))
}

pub(super) async fn delete_media(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<UploadResponse>, AppError> {
    current_admin(&state, &headers).await?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("File not found"))?;
    let row = media_use_cases::delete_media(&state, id).await?;
    Ok(Json(UploadResponse { items: vec![row] }))
}
