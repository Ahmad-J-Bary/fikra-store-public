//! Media library reads and deletes. Upload stays in the HTTP adapter because it
//! streams multipart bytes to disk.

use crate::application::records::{MediaListResponse, MediaRow, QuotaDto};
use crate::errors::AppError;
use crate::state::AppState;
use uuid::Uuid;

pub async fn list_media(state: &AppState) -> Result<MediaListResponse, AppError> {
    let mut response = state.store.list_media().await?;
    response.quota = QuotaDto {
        used_bytes: response.quota.used_bytes,
        total_bytes: state.storage.quota_bytes(),
        file_count: response.quota.file_count,
    };
    Ok(response)
}

pub async fn delete_media(state: &AppState, id: Uuid) -> Result<MediaRow, AppError> {
    let row = state
        .store
        .fetch_media(id)
        .await?
        .ok_or_else(|| AppError::not_found("File not found"))?;
    if row.used_in > 0 {
        return Err(AppError::Validation(format!(
            "This file is used in {} product(s). Remove it from the products first.",
            row.used_in
        )));
    }
    state.store.delete_media(id).await?;
    let disk_path = state.storage.media_dir().join(&row.file_name);
    if let Err(err) = tokio::fs::remove_file(&disk_path).await {
        tracing::warn!("Could not delete {}: {err}", disk_path.display());
    }
    Ok(row)
}
