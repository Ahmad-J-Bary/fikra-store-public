use std::env;
use serde::Deserialize;

/// Application settings loaded from environment variables
#[derive(Debug, Clone, Deserialize)]
pub struct Settings {
    /// Server address (e.g., "127.0.0.1:3000")
    pub server_addr: String,
    /// Database connection URL
    pub database_url: String,
    /// JWT issuer for authentication (reserved for a later phase)
    #[allow(dead_code)]
    pub jwt_issuer: String,
}

impl Settings {
    /// Load settings from environment variables with defaults
    pub fn load() -> Result<Settings, String> {
        let database_url = env::var("DATABASE_URL")
            .unwrap_or_else(|_| "postgres://store:store@127.0.0.1:5433/store".to_string());

        Ok(Self {
            server_addr: env::var("SERVER_ADDR").unwrap_or_else(|_| "127.0.0.1:3000".to_string()),
            database_url,
            jwt_issuer: env::var("JWT_ISSUER").unwrap_or_else(|_| "mvp-store-rust".to_string()),
        })
    }
}