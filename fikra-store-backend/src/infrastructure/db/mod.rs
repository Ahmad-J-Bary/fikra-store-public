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

use sqlx::postgres::{PgConnectOptions, PgPool, PgPoolOptions, PgSslMode};
use std::str::FromStr;
use std::time::Duration;

/// Database connection pool.
pub type DbPool = PgPool;

/// Local Docker Postgres on Windows often hangs with the default TLS negotiation.
pub fn normalize_database_url(url: &str) -> String {
    if url.is_empty() || url.contains("sslmode=") {
        return url.to_string();
    }
    format!(
        "{url}{}sslmode=disable",
        if url.contains('?') { '&' } else { '?' }
    )
}

/// Connect to PostgreSQL with a short timeout so the API can boot without a database.
pub async fn connect(database_url: &str) -> Result<DbPool, sqlx::Error> {
    let url = normalize_database_url(database_url);
    let options = PgConnectOptions::from_str(&url)?.ssl_mode(PgSslMode::Disable);
    PgPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(15))
        .connect_with(options)
        .await
}

/// Apply every migration in ./migrations once, tracked in _sqlx_migrations.
pub async fn migrate(pool: &DbPool) -> Result<(), sqlx::migrate::MigrateError> {
    sqlx::migrate!("./migrations").run(pool).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn local_docker_pool_connects() {
        let _ = dotenvy::dotenv_override();
        let url = std::env::var("DATABASE_URL").unwrap_or_default();
        if url.is_empty() {
            return;
        }
        connect(&url).await.expect("postgres pool");
    }
}
