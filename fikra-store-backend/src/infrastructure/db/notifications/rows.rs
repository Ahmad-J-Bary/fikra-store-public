//! Notification and activity shapes.

use crate::domain::catalog::Localized;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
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
        title: Localized {
            ar: row.title_ar,
            en: row.title_en,
        },
        body: Localized {
            ar: row.body_ar,
            en: row.body_en,
        },
        link: row.link,
        read: row.read_at.is_some(),
        created_at: row.created_at.to_rfc3339(),
    }
}
