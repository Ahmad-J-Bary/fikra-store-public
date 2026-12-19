//! The admin notification inbox.

use super::rows::{NotificationListDto, NotificationRow, NotificationSummaryDto, to_dto};
use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use sqlx::PgConnection;
use uuid::Uuid;

pub async fn list_notifications(pool: &DbPool) -> Result<NotificationListDto, sqlx::Error> {
    let rows = sqlx::query_as::<_, NotificationRow>(
        "SELECT id, kind, title_ar, title_en, body_ar, body_en, link, read_at, created_at
         FROM notifications ORDER BY created_at DESC LIMIT 50",
    )
    .fetch_all(pool)
    .await?;
    let unread: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM notifications WHERE read_at IS NULL")
            .fetch_one(pool)
            .await?;
    Ok(NotificationListDto {
        items: rows.into_iter().map(to_dto).collect(),
        unread,
    })
}

pub async fn summary(pool: &DbPool) -> Result<NotificationSummaryDto, sqlx::Error> {
    let unread: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM notifications WHERE read_at IS NULL")
            .fetch_one(pool)
            .await?;
    let unread_orders: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM notifications WHERE read_at IS NULL AND kind = 'order'",
    )
    .fetch_one(pool)
    .await?;
    let latest: Option<DateTime<Utc>> =
        sqlx::query_scalar("SELECT MAX(created_at) FROM notifications")
            .fetch_one(pool)
            .await?;
    Ok(NotificationSummaryDto {
        unread,
        unread_orders,
        latest_at: latest.map(|at| at.to_rfc3339()).unwrap_or_default(),
    })
}

/// Mark the given notifications read, or every unread one when no ids are given.
pub async fn mark_read(pool: &DbPool, ids: &[Uuid]) -> Result<NotificationSummaryDto, sqlx::Error> {
    if ids.is_empty() {
        sqlx::query("UPDATE notifications SET read_at = now() WHERE read_at IS NULL")
            .execute(pool)
            .await?;
    } else {
        sqlx::query(
            "UPDATE notifications SET read_at = now() WHERE read_at IS NULL AND id = ANY($1)",
        )
        .bind(ids)
        .execute(pool)
        .await?;
    }
    let unread: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM notifications WHERE read_at IS NULL")
            .fetch_one(pool)
            .await?;
    let unread_orders: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM notifications WHERE read_at IS NULL AND kind = 'order'",
    )
    .fetch_one(pool)
    .await?;
    Ok(NotificationSummaryDto {
        unread,
        unread_orders,
        latest_at: String::new(),
    })
}

pub async fn delete_notification(pool: &DbPool, id: Uuid) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM notifications WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

/// Add one notification. Safe to call inside the order transaction.
pub async fn push(
    conn: &mut PgConnection,
    kind: &str,
    title_ar: &str,
    title_en: &str,
    body_ar: &str,
    body_en: &str,
    link: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO notifications (id, kind, title_ar, title_en, body_ar, body_en, link)
         VALUES ($1,$2,$3,$4,$5,$6,$7)",
    )
    .bind(Uuid::new_v4())
    .bind(kind)
    .bind(title_ar)
    .bind(title_en)
    .bind(body_ar)
    .bind(body_en)
    .bind(link)
    .execute(conn)
    .await?;
    Ok(())
}
