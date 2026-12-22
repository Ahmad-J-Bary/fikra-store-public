use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;
use uuid::Uuid;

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

pub async fn list_media(pool: &DbPool) -> Result<MediaListResponse, sqlx::Error> {
    let items =
        sqlx::query_as::<_, MediaRow>(&format!("{SELECT_MEDIA} ORDER BY m.created_at DESC"))
            .fetch_all(pool)
            .await?;
    let (file_count, used_bytes): (i64, Option<i64>) = sqlx::query_as(
        "SELECT count(*)::bigint, COALESCE(sum(size_bytes), 0)::bigint FROM media_files",
    )
    .fetch_one(pool)
    .await?;
    Ok(MediaListResponse {
        items,
        quota: QuotaDto {
            used_bytes: used_bytes.unwrap_or(0),
            total_bytes: 0,
            file_count,
        },
    })
}

pub async fn used_bytes(pool: &DbPool) -> Result<i64, sqlx::Error> {
    sqlx::query_scalar("SELECT COALESCE(sum(size_bytes), 0)::bigint FROM media_files")
        .fetch_one(pool)
        .await
}

/// Hold the store-wide upload lock until the returned transaction ends.
pub async fn begin_quota_lock(
    pool: &DbPool,
) -> Result<sqlx::Transaction<'static, sqlx::Postgres>, sqlx::Error> {
    let mut tx = pool.begin().await?;
    sqlx::query("SELECT pg_advisory_xact_lock(872341)")
        .execute(&mut *tx)
        .await?;
    Ok(tx)
}

pub async fn used_bytes_in(
    tx: &mut sqlx::Transaction<'_, sqlx::Postgres>,
) -> Result<i64, sqlx::Error> {
    sqlx::query_scalar("SELECT COALESCE(sum(size_bytes), 0)::bigint FROM media_files")
        .fetch_one(&mut **tx)
        .await
}

pub async fn fetch_media(pool: &DbPool, id: Uuid) -> Result<Option<MediaRow>, sqlx::Error> {
    sqlx::query_as::<_, MediaRow>(&format!("{SELECT_MEDIA} WHERE m.id = $1"))
        .bind(id)
        .fetch_optional(pool)
        .await
}

pub struct NewMedia<'a> {
    pub id: Uuid,
    pub url: &'a str,
    pub file_name: &'a str,
    pub original_name: &'a str,
    pub mime: &'a str,
    pub kind: &'a str,
    pub size_bytes: i64,
}

pub async fn insert_media(pool: &DbPool, item: &NewMedia<'_>) -> Result<MediaRow, sqlx::Error> {
    sqlx::query(
        "INSERT INTO media_files (id, url, file_name, original_name, mime, kind, size_bytes)
         VALUES ($1,$2,$3,$4,$5,$6,$7)",
    )
    .bind(item.id)
    .bind(item.url)
    .bind(item.file_name)
    .bind(item.original_name)
    .bind(item.mime)
    .bind(item.kind)
    .bind(item.size_bytes)
    .execute(pool)
    .await?;
    sqlx::query_as::<_, MediaRow>(&format!("{SELECT_MEDIA} WHERE m.id = $1"))
        .bind(item.id)
        .fetch_one(pool)
        .await
}

pub async fn insert_media_in(
    tx: &mut sqlx::Transaction<'_, sqlx::Postgres>,
    item: &NewMedia<'_>,
) -> Result<MediaRow, sqlx::Error> {
    sqlx::query(
        "INSERT INTO media_files (id, url, file_name, original_name, mime, kind, size_bytes)
         VALUES ($1,$2,$3,$4,$5,$6,$7)",
    )
    .bind(item.id)
    .bind(item.url)
    .bind(item.file_name)
    .bind(item.original_name)
    .bind(item.mime)
    .bind(item.kind)
    .bind(item.size_bytes)
    .execute(&mut **tx)
    .await?;
    sqlx::query_as::<_, MediaRow>(&format!("{SELECT_MEDIA} WHERE m.id = $1"))
        .bind(item.id)
        .fetch_one(&mut **tx)
        .await
}

pub async fn delete_media(pool: &DbPool, id: Uuid) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM media_files WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}
