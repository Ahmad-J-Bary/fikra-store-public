//! The admin activity log.

use super::rows::{ActivityDto, ActivityRow, CreateActivityRequest};
use crate::domain::catalog::Localized;
use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use sqlx::PgConnection;
use uuid::Uuid;

pub async fn list_activity(
    pool: &DbPool,
    kind: &str,
    limit: i64,
) -> Result<Vec<ActivityDto>, sqlx::Error> {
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
            action: Localized {
                ar: row.action_ar,
                en: row.action_en,
            },
            target: Localized {
                ar: row.target_ar,
                en: row.target_en,
            },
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
        action: Localized {
            ar: body.action_ar.clone(),
            en: body.action_en.clone(),
        },
        target: Localized {
            ar: body.target_ar.clone(),
            en: body.target_en.clone(),
        },
        kind: body.kind.clone(),
    })
}

/// Add one activity row. Safe to call inside the order transaction.
pub async fn log_on_pool(
    pool: &DbPool,
    actor: &str,
    kind: &str,
    action_ar: &str,
    action_en: &str,
    target_ar: &str,
    target_en: &str,
) -> Result<(), sqlx::Error> {
    let mut conn = pool.acquire().await?;
    log(
        &mut conn, actor, kind, action_ar, action_en, target_ar, target_en,
    )
    .await
}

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
