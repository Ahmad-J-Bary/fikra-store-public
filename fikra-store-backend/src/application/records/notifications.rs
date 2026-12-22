use crate::domain::catalog::Localized;
use serde::{Deserialize, Serialize};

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
