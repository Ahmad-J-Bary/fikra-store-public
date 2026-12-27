//! Admin notifications.

use crate::adapters::http::auth::current_admin;
use crate::application::notifications as notification_use_cases;
use crate::application::records::{NotificationListDto, NotificationSummaryDto, ReadRequest};
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::{Path, State};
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

async fn list_notifications(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<NotificationListDto>, AppError> {
    current_admin(&state, &headers).await?;
    Ok(Json(
        notification_use_cases::list_notifications(&state).await?,
    ))
}

async fn summary(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<NotificationSummaryDto>, AppError> {
    current_admin(&state, &headers).await?;
    Ok(Json(notification_use_cases::summary(&state).await?))
}

async fn mark_read(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<ReadRequest>,
) -> Result<Json<NotificationSummaryDto>, AppError> {
    current_admin(&state, &headers).await?;
    let ids: Vec<Uuid> = body
        .ids
        .iter()
        .filter_map(|id| Uuid::parse_str(id).ok())
        .collect();
    Ok(Json(notification_use_cases::mark_read(&state, &ids).await?))
}

async fn mark_all_read(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<NotificationSummaryDto>, AppError> {
    current_admin(&state, &headers).await?;
    Ok(Json(notification_use_cases::mark_read(&state, &[]).await?))
}

async fn delete_notification(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<serde_json::Value>, AppError> {
    current_admin(&state, &headers).await?;
    let uuid =
        Uuid::parse_str(&id).map_err(|_| AppError::validation_error("Unknown notification"))?;
    notification_use_cases::delete_notification(&state, uuid).await?;
    Ok(Json(serde_json::json!({ "success": true })))
}
