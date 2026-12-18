//! Admin notifications and activity log.

use crate::adapters::http::auth::current_admin;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::notifications::{
    ActivityDto, ActivityQuery, CreateActivityRequest, NotificationListDto, NotificationSummaryDto,
    ReadRequest,
};
use crate::state::AppState;
use axum::extract::{Path, Query, State};
use axum::http::HeaderMap;
use axum::routing::get;
use axum::{Json, Router};
use uuid::Uuid;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_notifications))
        .route("/summary", get(summary))
        .route("/read", axum::routing::post(mark_read))
        .route("/read-all", axum::routing::post(mark_all_read))
        .route("/:id", axum::routing::delete(delete_notification))
}

pub fn activity_router() -> Router<AppState> {
    Router::new().route("/", get(list_activity).post(create_activity))
}

async fn list_notifications(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<NotificationListDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(db::notifications::list_notifications(pool).await?))
}

async fn summary(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<NotificationSummaryDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(db::notifications::summary(pool).await?))
}

async fn mark_read(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<ReadRequest>,
) -> Result<Json<NotificationSummaryDto>, AppError> {
    current_admin(&state, &headers).await?;
    let ids: Vec<Uuid> = body.ids.iter().filter_map(|id| Uuid::parse_str(id).ok()).collect();
    let pool = state.db()?;
    Ok(Json(db::notifications::mark_read(pool, &ids).await?))
}

async fn mark_all_read(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<NotificationSummaryDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(db::notifications::mark_read(pool, &[]).await?))
}

async fn delete_notification(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<serde_json::Value>, AppError> {
    current_admin(&state, &headers).await?;
    let uuid = Uuid::parse_str(&id).map_err(|_| AppError::validation_error("Unknown notification"))?;
    let pool = state.db()?;
    db::notifications::delete_notification(pool, uuid).await?;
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
    Ok(Json(db::notifications::list_activity(pool, &kind, limit).await?))
}

async fn create_activity(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<CreateActivityRequest>,
) -> Result<Json<ActivityDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(db::notifications::create_activity(pool, &body).await?))
}
