//! Admin notification and activity use cases.

use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::notifications::{
    ActivityDto, CreateActivityRequest, NotificationListDto, NotificationSummaryDto,
};
use crate::state::AppState;
use uuid::Uuid;

pub async fn list_notifications(state: &AppState) -> Result<NotificationListDto, AppError> {
    Ok(db::notifications::list_notifications(state.db()?).await?)
}

pub async fn summary(state: &AppState) -> Result<NotificationSummaryDto, AppError> {
    Ok(db::notifications::summary(state.db()?).await?)
}

pub async fn mark_read(state: &AppState, ids: &[Uuid]) -> Result<NotificationSummaryDto, AppError> {
    Ok(db::notifications::mark_read(state.db()?, ids).await?)
}

pub async fn delete_notification(state: &AppState, id: Uuid) -> Result<(), AppError> {
    db::notifications::delete_notification(state.db()?, id).await?;
    Ok(())
}

pub async fn list_activity(
    state: &AppState,
    kind: &str,
    limit: i64,
) -> Result<Vec<ActivityDto>, AppError> {
    Ok(db::notifications::list_activity(state.db()?, kind, limit).await?)
}

pub async fn create_activity(
    state: &AppState,
    body: &CreateActivityRequest,
) -> Result<ActivityDto, AppError> {
    Ok(db::notifications::create_activity(state.db()?, body).await?)
}
