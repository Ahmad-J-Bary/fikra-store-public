pub mod db;
pub mod mail;
pub mod media;
pub mod rate_limit;
pub mod runtime;
pub mod security;
pub mod seed;
pub mod store;
pub mod whatsapp;

impl From<sqlx::Error> for crate::errors::AppError {
    fn from(err: sqlx::Error) -> Self {
        tracing::error!("database error: {err}");
        crate::errors::AppError::Internal("Database error".to_string())
    }
}
