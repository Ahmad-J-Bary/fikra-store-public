//! Media upload, list, delete and serve for product images and videos.

use crate::adapters::http::auth::current_admin;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::media::{MediaListResponse, MediaRow, NewMedia, QuotaDto, UploadResponse};
use crate::state::AppState;
use axum::extract::{DefaultBodyLimit, Multipart, Path, State};
use axum::http::HeaderMap;
use axum::routing::{delete, get, post};
use axum::{Json, Router};
use std::path::PathBuf;
use tokio::io::AsyncWriteExt;
use uuid::Uuid;

pub const MAX_IMAGE_BYTES: usize = 10 * 1024 * 1024;
pub const MAX_VIDEO_BYTES: usize = 200 * 1024 * 1024;
/// Whole-request limit: one video plus some images.
pub const MAX_REQUEST_BYTES: usize = MAX_VIDEO_BYTES + MAX_IMAGE_BYTES * 4;

/// Identify a file from its first bytes. The browser-supplied type is not trusted.
fn detect(data: &[u8]) -> Option<(&'static str, &'static str, &'static str)> {
    if data.starts_with(&[0xFF, 0xD8, 0xFF]) {
        return Some(("image", "image/jpeg", "jpg"));
    }
    if data.starts_with(&[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) {
        return Some(("image", "image/png", "png"));
    }
    if data.starts_with(b"GIF87a") || data.starts_with(b"GIF89a") {
        return Some(("image", "image/gif", "gif"));
    }
    if data.len() > 12 && &data[0..4] == b"RIFF" && &data[8..12] == b"WEBP" {
        return Some(("image", "image/webp", "webp"));
    }
    if data.len() > 12 && &data[4..8] == b"ftyp" {
        let brand = &data[8..12];
        if brand == b"qt  " {
            return Some(("video", "video/quicktime", "mov"));
        }
        return Some(("video", "video/mp4", "mp4"));
    }
    if data.starts_with(&[0x1A, 0x45, 0xDF, 0xA3]) {
        return Some(("video", "video/webm", "webm"));
    }
    None
}

fn human_name(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .filter(|c| !c.is_control())
        .take(200)
        .collect();
    if cleaned.trim().is_empty() {
        "file".to_string()
    } else {
        cleaned
    }
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_media))
        .route("/upload", post(upload_media))
        .route("/:id", delete(delete_media))
        .layer(DefaultBodyLimit::max(MAX_REQUEST_BYTES))
}

async fn list_media(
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

fn unsupported(name: &str) -> AppError {
    AppError::Validation(format!(
        "{name}: unsupported file. Use JPG, PNG, WebP, GIF, MP4, WebM or MOV."
    ))
}

fn too_large(name: &str, limit: usize) -> AppError {
    AppError::Validation(format!(
        "{name}: file is too large. The limit is {} MB.",
        limit / (1024 * 1024)
    ))
}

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

async fn upload_media(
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
    let mut used = db::media::used_bytes(pool).await?;

    while let Some(mut field) = multipart
        .next_field()
        .await
        .map_err(|err| AppError::Validation(format!("Upload failed while reading the file: {err}")))?
    {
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
                        let limit = if kind == "video" { MAX_VIDEO_BYTES } else { MAX_IMAGE_BYTES };
                        if total > limit {
                            return Err(too_large(&original_name, limit));
                        }
                        let file_name = format!("{id}.{ext}");
                        let path = dir.join(&file_name);
                        let mut file = tokio::fs::File::create(&path)
                            .await
                            .map_err(|err| AppError::Internal(format!("Cannot save the file: {err}")))?;
                        file.write_all(&head)
                            .await
                            .map_err(|err| AppError::Internal(format!("Cannot save the file: {err}")))?;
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
            let limit = if kind == "video" { MAX_VIDEO_BYTES } else { MAX_IMAGE_BYTES };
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

    if saved.is_empty() {
        return Err(AppError::Validation(
            "No file was sent. Choose an image or a video.".to_string(),
        ));
    }

    Ok(Json(UploadResponse { items: saved }))
}

async fn delete_media(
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
