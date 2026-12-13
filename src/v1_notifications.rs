use crate::auth::current_admin;
use crate::errors::AppError;
use crate::state::AppState;
use crate::v1_products::Localized;
use axum::extract::{Path, Query, State};
use axum::http::HeaderMap;
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, PgConnection};
use uuid::Uuid;

#[derive(FromRow)]
struct NotificationRow {
    id: Uuid,
    kind: String,
    title_ar: String,
    title_en: String,
    body_ar: String,
    body_en: String,
    link: String,
    read_at: Option<DateTime<Utc>>,
    created_at: DateTime<Utc>,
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
struct ActivityRow {
    id: Uuid,
    actor: String,
    action_ar: String,
    action_en: String,
    target_ar: String,
    target_en: String,
    kind: String,
    created_at: DateTime<Utc>,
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

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_notifications))
        .route("/summary", get(summary))
        .route("/read", post(mark_read))
        .route("/read-all", post(mark_all_read))
        .route("/:id", axum::routing::delete(delete_notification))
}

pub fn activity_router() -> Router<AppState> {
    Router::new().route("/", get(list_activity).post(create_activity))
}

fn to_dto(row: NotificationRow) -> NotificationDto {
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

async fn list_notifications(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<NotificationListDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = sqlx::query_as::<_, NotificationRow>(
        "SELECT id, kind, title_ar, title_en, body_ar, body_en, link, read_at, created_at
         FROM notifications ORDER BY created_at DESC LIMIT 50",
    )
    .fetch_all(pool)
    .await?;
    let unread: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM notifications WHERE read_at IS NULL")
        .fetch_one(pool)
        .await?;
    Ok(Json(NotificationListDto {
        items: rows.into_iter().map(to_dto).collect(),
        unread,
    }))
}

async fn summary(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<NotificationSummaryDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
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
    Ok(Json(NotificationSummaryDto {
        unread,
        unread_orders,
        latest_at: latest.map(|at| at.to_rfc3339()).unwrap_or_default(),
    }))
}

async fn mark_read(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<ReadRequest>,
) -> Result<Json<NotificationSummaryDto>, AppError> {
    current_admin(&state, &headers).await?;
    let ids: Vec<Uuid> = body.ids.iter().filter_map(|id| Uuid::parse_str(id).ok()).collect();
    mark_ids(&state, &ids).await
}

async fn mark_all_read(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<NotificationSummaryDto>, AppError> {
    current_admin(&state, &headers).await?;
    mark_ids(&state, &[]).await
}

/// Mark the given notifications read, or every unread one when no ids are given.
async fn mark_ids(state: &AppState, ids: &[Uuid]) -> Result<Json<NotificationSummaryDto>, AppError> {
    let pool = state.db()?;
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
    Ok(Json(NotificationSummaryDto { unread, unread_orders, latest_at: String::new() }))
}

async fn delete_notification(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<serde_json::Value>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let uuid = Uuid::parse_str(&id).map_err(|_| AppError::validation_error("Unknown notification"))?;
    sqlx::query("DELETE FROM notifications WHERE id = $1")
        .bind(uuid)
        .execute(pool)
        .await?;
    Ok(Json(serde_json::json!({ "success": true })))
}

async fn list_activity(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<ActivityQuery>,
) -> Result<Json<Vec<ActivityDto>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let limit = query.limit.unwrap_or(200).clamp(1, 500);
    let kind = query.kind.unwrap_or_default();
    let rows = sqlx::query_as::<_, ActivityRow>(
        "SELECT id, actor, action_ar, action_en, target_ar, target_en, kind, created_at
         FROM activity_log
         WHERE ($1 = '' OR kind = $1)
         ORDER BY created_at DESC LIMIT $2",
    )
    .bind(&kind)
    .bind(limit)
    .fetch_all(pool)
    .await?;
    Ok(Json(
        rows.into_iter()
            .map(|row| ActivityDto {
                id: row.id.to_string(),
                at: row.created_at.to_rfc3339(),
                actor: row.actor,
                action: Localized { ar: row.action_ar, en: row.action_en },
                target: Localized { ar: row.target_ar, en: row.target_en },
                kind: row.kind,
            })
            .collect(),
    ))
}

async fn create_activity(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<CreateActivityRequest>,
) -> Result<Json<ActivityDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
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
    Ok(Json(ActivityDto {
        id: id.to_string(),
        at: created_at.to_rfc3339(),
        actor: body.actor,
        action: Localized { ar: body.action_ar, en: body.action_en },
        target: Localized { ar: body.target_ar, en: body.target_en },
        kind: body.kind,
    }))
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
