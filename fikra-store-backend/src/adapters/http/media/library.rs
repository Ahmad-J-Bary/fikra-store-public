//! List the media library and delete a file that no product uses.

use crate::adapters::http::auth::current_admin;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::media::{MediaListResponse, QuotaDto, UploadResponse};
use crate::state::AppState;
use axum::extract::{Path, State};
use axum::http::HeaderMap;
use axum::Json;
use uuid::Uuid;

pub(super) async fn list_media(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<MediaListResponse>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let mut response = db::media::list_media(pool).await?;
    response.quota = QuotaDto {
        used_bytes: response.quota.used_bytes,
        total_bytes: state.storage.quota_bytes(),
        file_count: response.quota.file_count,
    };
    Ok(Json(response))
}

pub(super) async fn delete_media(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<UploadResponse>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("File not found"))?;
    let row = db::media::fetch_media(pool, id)
        .await?
        .ok_or_else(|| AppError::not_found("File not found"))?;

    if row.used_in > 0 {
        return Err(AppError::Validation(format!(
            "This file is used in {} product(s). Remove it from the products first.",
            row.used_in
        )));
    }

    db::media::delete_media(pool, id).await?;
    let disk_path = state.storage.media_dir().join(&row.file_name);
    if let Err(err) = tokio::fs::remove_file(&disk_path).await {
        tracing::warn!("Could not delete {}: {err}", disk_path.display());
    }
    Ok(Json(UploadResponse { items: vec![row] }))
}


