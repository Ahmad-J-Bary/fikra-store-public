use crate::domain::catalog::Localized;
use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, PgConnection};
use uuid::Uuid;

#[derive(FromRow)]
pub struct NotificationRow {
    pub id: Uuid,
    pub kind: String,
    pub title_ar: String,
    pub title_en: String,
    pub body_ar: String,
    pub body_en: String,
    pub link: String,
    pub read_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NotificationDto {
    pub id: String,
    pub kind: String,
    pub title: Localized,
    pub body: Localized,
    pub link: String,
    pub read: bool,
    pub created_at: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NotificationListDto {
    pub items: Vec<NotificationDto>,
    pub unread: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NotificationSummaryDto {
    pub unread: i64,
    pub unread_orders: i64,
    /// Newest notification time, or an empty string when there is none.
    pub latest_at: String,
}

#[derive(Deserialize, Default)]
pub struct ReadRequest {
    /// Empty or missing marks every notification read.
    #[serde(default)]
    pub ids: Vec<String>,
}

#[derive(FromRow)]
pub struct ActivityRow {
    pub id: Uuid,
    pub actor: String,
    pub action_ar: String,
    pub action_en: String,
    pub target_ar: String,
    pub target_en: String,
    pub kind: String,
    pub created_at: DateTime<Utc>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActivityDto {
    pub id: String,
    pub at: String,
    pub actor: String,
    pub action: Localized,
    pub target: Localized,
    pub kind: String,
}

#[derive(Deserialize)]
pub struct ActivityQuery {
    #[serde(default)]
    pub kind: Option<String>,
    #[serde(default)]
    pub limit: Option<i64>,
}

#[derive(Deserialize)]
pub struct CreateActivityRequest {
    pub actor: String,
    pub kind: String,
    pub action_ar: String,
    pub action_en: String,
    #[serde(default)]
    pub target_ar: String,
    #[serde(default)]
    pub target_en: String,
}

pub fn to_dto(row: NotificationRow) -> NotificationDto {
    NotificationDto {
        id: row.id.to_string(),
        kind: row.kind,
        title: Localized { ar: row.title_ar, en: row.title_en },
        body: Localized { ar: row.body_ar, en: row.body_en },
        link: row.link,
        read: row.read_at.is_some(),
        created_at: row.created_at.to_rfc3339(),
    }
}

pub async fn list_notifications(pool: &DbPool) -> Result<NotificationListDto, sqlx::Error> {
    let rows = sqlx::query_as::<_, NotificationRow>(
        "SELECT id, kind, title_ar, title_en, body_ar, body_en, link, read_at, created_at
         FROM notifications ORDER BY created_at DESC LIMIT 50",
    )
    .fetch_all(pool)
    .await?;
    let unread: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM notifications WHERE read_at IS NULL")
        .fetch_one(pool)
        .await?;
    Ok(NotificationListDto {
        items: rows.into_iter().map(to_dto).collect(),
        unread,
    })
}

pub async fn summary(pool: &DbPool) -> Result<NotificationSummaryDto, sqlx::Error> {
    let unread: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM notifications WHERE read_at IS NULL")
        .fetch_one(pool)
        .await?;
    let unread_orders: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM notifications WHERE read_at IS NULL AND kind = 'order'",
    )
    .fetch_one(pool)
    .await?;
    let latest: Option<DateTime<Utc>> = sqlx::query_scalar("SELECT MAX(created_at) FROM notifications")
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
        sqlx::query("UPDATE notifications SET read_at = now() WHERE read_at IS NULL AND id = ANY($1)")
            .bind(ids)
            .execute(pool)
            .await?;
    }
    let unread: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM notifications WHERE read_at IS NULL")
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

pub async fn list_activity(pool: &DbPool, kind: &str, limit: i64) -> Result<Vec<ActivityDto>, sqlx::Error> {
    let rows = sqlx::query_as::<_, ActivityRow>(
        "SELECT id, actor, action_ar, action_en, target_ar, target_en, kind, created_at
         FROM activity_log
         WHERE ($1 = '' OR kind = $1)
         ORDER BY created_at DESC LIMIT $2",
    )
    .bind(kind)
    .bind(limit)
    .fetch_all(pool)
    .await?;
    Ok(rows
        .into_iter()
        .map(|row| ActivityDto {
            id: row.id.to_string(),
            at: row.created_at.to_rfc3339(),
            actor: row.actor,
            action: Localized { ar: row.action_ar, en: row.action_en },
            target: Localized { ar: row.target_ar, en: row.target_en },
            kind: row.kind,
        })
        .collect())
}

pub async fn create_activity(
    pool: &DbPool,
    body: &CreateActivityRequest,
) -> Result<ActivityDto, sqlx::Error> {
    let id = Uuid::new_v4();
    let created_at: DateTime<Utc> = sqlx::query_scalar(
        "INSERT INTO activity_log (id, actor, action_ar, action_en, target_ar, target_en, kind)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING created_at",
    )
    .bind(id)
    .bind(body.actor.trim())
    .bind(&body.action_ar)
    .bind(&body.action_en)
    .bind(&body.target_ar)
    .bind(&body.target_en)
    .bind(&body.kind)
    .fetch_one(pool)
    .await?;
    Ok(ActivityDto {
        id: id.to_string(),
        at: created_at.to_rfc3339(),
        actor: body.actor.clone(),
        action: Localized { ar: body.action_ar.clone(), en: body.action_en.clone() },
        target: Localized { ar: body.target_ar.clone(), en: body.target_en.clone() },
        kind: body.kind.clone(),
    })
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

/// Add one activity row. Safe to call inside the order transaction.
pub async fn log(
    conn: &mut PgConnection,
    actor: &str,
    kind: &str,
    action_ar: &str,
    action_en: &str,
    target_ar: &str,
    target_en: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO activity_log (id, actor, action_ar, action_en, target_ar, target_en, kind)
         VALUES ($1,$2,$3,$4,$5,$6,$7)",
    )
    .bind(Uuid::new_v4())
    .bind(actor)
    .bind(action_ar)
    .bind(action_en)
    .bind(target_ar)
    .bind(target_en)
    .bind(kind)
    .execute(conn)
    .await?;
    Ok(())
}
