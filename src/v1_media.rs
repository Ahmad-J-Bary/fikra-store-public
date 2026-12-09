//! Media service: upload, list, delete and serve product images and videos.
//! Files are written to disk (MEDIA_DIR) and recorded in the `media_files` table.

use crate::auth::current_admin;
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::{DefaultBodyLimit, Multipart, Path, State};
use axum::http::HeaderMap;
use axum::routing::{delete, get, post};
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;
use std::path::PathBuf;
use tokio::io::AsyncWriteExt;
use uuid::Uuid;

pub const MAX_IMAGE_BYTES: usize = 10 * 1024 * 1024;
pub const MAX_VIDEO_BYTES: usize = 200 * 1024 * 1024;
/// Whole-request limit: one video plus some images.
pub const MAX_REQUEST_BYTES: usize = MAX_VIDEO_BYTES + MAX_IMAGE_BYTES * 4;

const DEFAULT_QUOTA_BYTES: i64 = 5 * 1024 * 1024 * 1024;

pub fn media_dir() -> PathBuf {
    PathBuf::from(std::env::var("MEDIA_DIR").unwrap_or_else(|_| "uploads".to_string()))
}

pub fn quota_bytes() -> i64 {
    std::env::var("MEDIA_QUOTA_BYTES")
        .ok()
        .and_then(|value| value.parse::<i64>().ok())
        .filter(|value| *value > 0)
        .unwrap_or(DEFAULT_QUOTA_BYTES)
}

#[derive(FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaRow {
    pub id: Uuid,
    pub url: String,
    pub file_name: String,
    pub original_name: String,
    pub mime: String,
    pub kind: String,
    pub size_bytes: i64,
    pub created_at: DateTime<Utc>,
    pub used_in: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct QuotaDto {
    pub used_bytes: i64,
    pub total_bytes: i64,
    pub file_count: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaListResponse {
    pub items: Vec<MediaRow>,
    pub quota: QuotaDto,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UploadResponse {
    pub items: Vec<MediaRow>,
}

const SELECT_MEDIA: &str = "SELECT m.id, m.url, m.file_name, m.original_name, m.mime, m.kind,
        m.size_bytes, m.created_at,
        (SELECT count(*) FROM products p
          WHERE p.images @> ARRAY[m.url] OR p.video_url = m.url) AS used_in
     FROM media_files m";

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

async fn list_media(State(state): State<AppState>, headers: HeaderMap) -> Result<Json<MediaListResponse>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;

    let items = sqlx::query_as::<_, MediaRow>(&format!(
        "{SELECT_MEDIA} ORDER BY m.created_at DESC"
    ))
    .fetch_all(pool)
    .await?;

    let (file_count, used_bytes): (i64, Option<i64>) =
        sqlx::query_as("SELECT count(*)::bigint, COALESCE(sum(size_bytes), 0)::bigint FROM media_files")
            .fetch_one(pool)
            .await?;

    Ok(Json(MediaListResponse {
        items,
        quota: QuotaDto {
            used_bytes: used_bytes.unwrap_or(0),
            total_bytes: quota_bytes(),
            file_count,
        },
    }))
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
    let dir = media_dir();
    tokio::fs::create_dir_all(&dir)
        .await
        .map_err(|err| AppError::Internal(format!("Cannot create the media folder: {err}")))?;

    let mut saved = Vec::new();
    let mut used: i64 =
        sqlx::query_scalar("SELECT COALESCE(sum(size_bytes), 0)::bigint FROM media_files")
            .fetch_one(pool)
            .await?;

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
                        let limit = if kind == "video" {
                            MAX_VIDEO_BYTES
                        } else {
                            MAX_IMAGE_BYTES
                        };
                        if total > limit {
                            return Err(too_large(&original_name, limit));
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
                file.write_all(&chunk).await.map_err(|err| {
                    AppError::Internal(format!("Cannot save the file: {err}"))
                })?;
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
        if used + total as i64 > quota_bytes() {
            return Err(AppError::Validation(
                "Store storage is full. Delete some files and try again.".to_string(),
            ));
        }

        let url = format!("/media/{file_name}");
        let insert = sqlx::query(
            "INSERT INTO media_files (id, url, file_name, original_name, mime, kind, size_bytes)
             VALUES ($1,$2,$3,$4,$5,$6,$7)",
        )
        .bind(id)
        .bind(&url)
        .bind(&file_name)
        .bind(&original_name)
        .bind(mime)
        .bind(kind)
        .bind(total as i64)
        .execute(pool)
        .await;

        let mut guard = guard.expect("a saved file always has a guard");
        if let Err(err) = insert {
            // The guard removes the file when it is dropped.
            return Err(err.into());
        }
        guard.keep = true;
        used += total as i64;

        let row = sqlx::query_as::<_, MediaRow>(&format!("{SELECT_MEDIA} WHERE m.id = $1"))
            .bind(id)
            .fetch_one(pool)
            .await?;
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

    let row = sqlx::query_as::<_, MediaRow>(&format!("{SELECT_MEDIA} WHERE m.id = $1"))
        .bind(id)
        .fetch_optional(pool)
        .await?
        .ok_or_else(|| AppError::not_found("File not found"))?;

    if row.used_in > 0 {
        return Err(AppError::Validation(format!(
            "This file is used in {} product(s). Remove it from the products first.",
            row.used_in
        )));
    }

    sqlx::query("DELETE FROM media_files WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?;

    let disk_path = media_dir().join(&row.file_name);
    if let Err(err) = tokio::fs::remove_file(&disk_path).await {
        tracing::warn!("Could not delete {}: {err}", disk_path.display());
    }

    Ok(Json(UploadResponse { items: vec![row] }))
}
