use chrono::{DateTime, Utc};
use serde::Serialize;
use uuid::Uuid;

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaRow {
    pub id: Uuid,
    pub url: String,
    pub file_name: String,
    pub original_name: String,
    pub mime: String,
    pub kind: String,
    pub size_bytes: i64,
    pub created_at: DateTime<Utc>,
    pub used_in: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct QuotaDto {
    pub used_bytes: i64,
    pub total_bytes: i64,
    pub file_count: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaListResponse {
    pub items: Vec<MediaRow>,
    pub quota: QuotaDto,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UploadResponse {
    pub items: Vec<MediaRow>,
}

pub struct NewMedia<'a> {
    pub id: Uuid,
    pub url: &'a str,
    pub file_name: &'a str,
    pub original_name: &'a str,
    pub mime: &'a str,
    pub kind: &'a str,
    pub size_bytes: i64,
}
