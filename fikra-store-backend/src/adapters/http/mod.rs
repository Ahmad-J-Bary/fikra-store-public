pub mod auth;
pub mod catalog;
pub mod cities;
pub mod customers;
pub mod error;
pub mod home;
pub mod identity;
pub mod marketers;
pub mod media;
pub mod notifications;
pub mod openapi;
mod openapi_schemas;
pub mod orders;
pub mod rate;
pub mod router;
pub mod settings;

pub const DEFAULT_PAGE_LIMIT: i64 = 100;
pub const MAX_PAGE_LIMIT: i64 = 200;

#[derive(serde::Deserialize, Default)]
pub struct PageQuery {
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

pub fn normalize_page(limit: Option<i64>, offset: Option<i64>) -> (i64, i64) {
    let limit = limit.unwrap_or(DEFAULT_PAGE_LIMIT).clamp(1, MAX_PAGE_LIMIT);
    let offset = offset.unwrap_or(0).max(0);
    (limit, offset)
}
