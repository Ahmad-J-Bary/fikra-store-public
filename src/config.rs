use std::env;
use serde::Deserialize;

/// Application settings loaded from environment variables
#[derive(Debug, Clone, Deserialize)]
pub struct Settings {
    /// Server address (e.g., "127.0.0.1:3000")
    pub server_addr: String,
    /// Database connection URL (holds the database password)
    pub database_url: String,
    /// JWT issuer for authentication (reserved for a later phase)
    #[allow(dead_code)]
    pub jwt_issuer: String,
}

/// Default database URL, used when DATABASE_URL is not set (docker-compose.yml values).
const DEFAULT_DATABASE_URL: &str = "postgres://fikra_app:12345678@127.0.0.1:5433/fikra_store";

impl Settings {
    /// Load settings from the .env file and from environment variables
    pub fn load() -> Result<Settings, String> {
        // The .env file keeps the database password out of the code.
        // It wins over variables that are already set in the shell.
        if let Err(err) = dotenvy::dotenv_override() {
            tracing::debug!(".env not loaded ({err}). Using the process environment.");
        }

        Ok(Self {
            server_addr: server_addr(),
            database_url: env::var("DATABASE_URL")
                .unwrap_or_else(|_| DEFAULT_DATABASE_URL.to_string()),
            jwt_issuer: env::var("JWT_ISSUER").unwrap_or_else(|_| "mvp-store-rust".to_string()),
        })
    }
}

/// SERVER_ADDR wins; otherwise HOST and PORT build the address.
fn server_addr() -> String {
    if let Ok(addr) = env::var("SERVER_ADDR") {
        if !addr.trim().is_empty() {
            return addr;
        }
    }

    let host = env::var("HOST")
        .ok()
        .filter(|value| !value.trim().is_empty())
        .unwrap_or_else(|| "127.0.0.1".to_string());
    let port = env::var("PORT")
        .ok()
        .filter(|value| !value.trim().is_empty())
        .unwrap_or_else(|| "3000".to_string());

    format!("{host}:{port}")
}
