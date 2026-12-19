//! Save an uploaded image or video, then record it in the library.

use super::sniff::{MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, detect, human_name, too_large, unsupported};
use crate::adapters::http::auth::current_admin;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::media::{MediaRow, NewMedia, UploadResponse};
use crate::state::AppState;
use axum::Json;
use axum::extract::{Multipart, State};
use axum::http::HeaderMap;
use std::path::PathBuf;
use tokio::io::AsyncWriteExt;
use uuid::Uuid;

/// Deletes a file that was written but not saved, for example when the database fails.
struct TempFile {
    path: PathBuf,
    keep: bool,
}

impl Drop for TempFile {
    fn drop(&mut self) {
        if self.keep {
            return;
        }
        let path = std::mem::take(&mut self.path);
        if let Ok(handle) = tokio::runtime::Handle::try_current() {
            handle.spawn(async move {
                let _ = tokio::fs::remove_file(path).await;
            });
        }
    }
}

pub(super) async fn upload_media(
    State(state): State<AppState>,
    headers: HeaderMap,
    mut multipart: Multipart,
) -> Result<Json<UploadResponse>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let dir = state.storage.media_dir();
    tokio::fs::create_dir_all(&dir)
        .await
        .map_err(|err| AppError::Internal(format!("Cannot create the media folder: {err}")))?;

    let mut saved: Vec<MediaRow> = Vec::new();
    // Serialize quota checks so two uploads cannot both pass the same remaining space.
    let mut quota_tx = db::media::begin_quota_lock(pool).await?;
    let mut used = db::media::used_bytes_in(&mut quota_tx).await?;

    while let Some(mut field) = multipart.next_field().await.map_err(|err| {
        AppError::Validation(format!("Upload failed while reading the file: {err}"))
    })? {
        let original_name = human_name(field.file_name().unwrap_or("file"));
        let id = Uuid::new_v4();

        // The file goes to disk in chunks. Only the first bytes stay in memory,
        // to learn the real type and pick the file name.
        let mut head: Vec<u8> = Vec::new();
        let mut handle: Option<tokio::fs::File> = None;
        let mut guard: Option<TempFile> = None;
        let mut chosen: Option<(&'static str, &'static str, String)> = None;
        let mut total: usize = 0;

        while let Some(chunk) = field
            .chunk()
            .await
            .map_err(|err| AppError::Validation(format!("Cannot read {original_name}: {err}")))?
        {
            total += chunk.len();

            if chosen.is_none() {
                head.extend_from_slice(&chunk);
                match detect(&head) {
                    Some((kind, mime, ext)) => {
                        let limit = if kind == "video" {
                            MAX_VIDEO_BYTES
                        } else {
                            MAX_IMAGE_BYTES
                        };
                        if total > limit {
                            return Err(too_large(&original_name, limit));
                        }
                        if used + total as i64 > state.storage.quota_bytes() {
                            return Err(AppError::Validation(
                                "Store storage is full. Delete some files and try again."
                                    .to_string(),
                            ));
                        }
                        let file_name = format!("{id}.{ext}");
                        let path = dir.join(&file_name);
                        let mut file = tokio::fs::File::create(&path).await.map_err(|err| {
                            AppError::Internal(format!("Cannot save the file: {err}"))
                        })?;
                        file.write_all(&head).await.map_err(|err| {
                            AppError::Internal(format!("Cannot save the file: {err}"))
                        })?;
                        chosen = Some((kind, mime, file_name));
                        handle = Some(file);
                        guard = Some(TempFile { path, keep: false });
                        head.clear();
                    }
                    // No known type fits in the first 16 bytes, so the file is not supported.
                    None if head.len() >= 16 => return Err(unsupported(&original_name)),
                    None => {}
                }
                continue;
            }

            let Some((kind, _, _)) = chosen else {
                unreachable!()
            };
            let limit = if kind == "video" {
                MAX_VIDEO_BYTES
            } else {
                MAX_IMAGE_BYTES
            };
            if total > limit {
                return Err(too_large(&original_name, limit));
            }
            if let Some(file) = handle.as_mut() {
                file.write_all(&chunk)
                    .await
                    .map_err(|err| AppError::Internal(format!("Cannot save the file: {err}")))?;
            }
        }

        let Some((kind, mime, file_name)) = chosen else {
            // An empty form field is not an error. Keep going.
            if total == 0 {
                continue;
            }
            return Err(unsupported(&original_name));
        };

        if let Some(mut file) = handle.take() {
            file.flush()
                .await
                .map_err(|err| AppError::Internal(format!("Cannot save the file: {err}")))?;
        }
        if used + total as i64 > state.storage.quota_bytes() {
            return Err(AppError::Validation(
                "Store storage is full. Delete some files and try again.".to_string(),
            ));
        }

        let url = format!("/media/{file_name}");
        let insert = db::media::insert_media(
            pool,
            &NewMedia {
                id,
                url: &url,
                file_name: &file_name,
                original_name: &original_name,
                mime,
                kind,
                size_bytes: total as i64,
            },
        )
        .await;

        let mut guard = guard.expect("a saved file always has a guard");
        let row = match insert {
            Ok(row) => row,
            // The guard removes the file when it is dropped.
            Err(err) => return Err(err.into()),
        };
        guard.keep = true;
        used += total as i64;
        saved.push(row);
    }
    quota_tx.commit().await?;

    if saved.is_empty() {
        return Err(AppError::Validation(
            "No file was sent. Choose an image or a video.".to_string(),
        ));
    }

    Ok(Json(UploadResponse { items: saved }))
}
