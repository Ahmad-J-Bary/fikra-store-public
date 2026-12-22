//! Admin notification and activity use cases.

use crate::application::records::{
    ActivityDto, CreateActivityRequest, NotificationListDto, NotificationSummaryDto,
};
use crate::errors::AppError;
use crate::state::AppState;
use uuid::Uuid;

pub async fn list_notifications(state: &AppState) -> Result<NotificationListDto, AppError> {
    state.store.list_notifications().await
}

pub async fn summary(state: &AppState) -> Result<NotificationSummaryDto, AppError> {
    state.store.notification_summary().await
}

pub async fn mark_read(state: &AppState, ids: &[Uuid]) -> Result<NotificationSummaryDto, AppError> {
    state.store.mark_notifications_read(ids).await
}

pub async fn delete_notification(state: &AppState, id: Uuid) -> Result<(), AppError> {
    state.store.delete_notification(id).await
}

pub async fn list_activity(
    state: &AppState,
    kind: &str,
    limit: i64,
) -> Result<Vec<ActivityDto>, AppError> {
    state.store.list_activity(kind, limit).await
}

pub async fn create_activity(
    state: &AppState,
    body: &CreateActivityRequest,
) -> Result<ActivityDto, AppError> {
    state.store.create_activity(body).await
}
