//! Media library reads and deletes. Upload stays in the HTTP adapter because it
//! streams multipart bytes to disk.

use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::media::{MediaListResponse, MediaRow, QuotaDto};
use crate::state::AppState;
use uuid::Uuid;

pub async fn list_media(state: &AppState) -> Result<MediaListResponse, AppError> {
    let mut response = db::media::list_media(state.db()?).await?;
    response.quota = QuotaDto {
        used_bytes: response.quota.used_bytes,
        total_bytes: state.storage.quota_bytes(),
        file_count: response.quota.file_count,
    };
    Ok(response)
}

pub async fn delete_media(state: &AppState, id: Uuid) -> Result<MediaRow, AppError> {
    let pool = state.db()?;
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
    Ok(row)
}
