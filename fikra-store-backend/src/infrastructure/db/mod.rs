//! PostgreSQL access. Every SQL query in the backend lives in this module tree.

pub mod catalog;
pub mod cities;
pub mod customers;
pub mod home;
pub mod identity;
pub mod marketers;
pub mod media;
pub mod notifications;
pub mod orders;
pub mod rate;
pub mod settings;

use sqlx::postgres::{PgPool, PgPoolOptions};
use std::time::Duration;

/// Database connection pool.
pub type DbPool = PgPool;

/// Connect to PostgreSQL with a short timeout so the API can boot without a database.
pub async fn connect(database_url: &str) -> Result<DbPool, sqlx::Error> {
    PgPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(3))
        .connect(database_url)
        .await
}

/// Apply every migration in ./migrations once, tracked in _sqlx_migrations.
pub async fn migrate(pool: &DbPool) -> Result<(), sqlx::migrate::MigrateError> {
    sqlx::migrate!("./migrations").run(pool).await
}
