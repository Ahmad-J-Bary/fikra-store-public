//! AppConfig reads every environment variable in one place.
//! No other module calls `std::env::var`.

use std::path::PathBuf;

const DEFAULT_DATABASE_URL: &str = "postgres://fikra_app:12345678@127.0.0.1:5433/fikra_store";
const DEFAULT_MEDIA_QUOTA_BYTES: i64 = 5 * 1024 * 1024 * 1024;
const DEFAULT_CORS_ORIGINS: &str = "http://127.0.0.1:8080,http://localhost:8080,http://127.0.0.1:5173,http://localhost:5173";

#[derive(Debug, Clone)]
pub struct WhatsAppConfig {
    pub access_token: String,
    pub phone_number_id: String,
    pub owner_number: String,
    pub api_version: String,
}

impl WhatsAppConfig {
    pub fn is_configured(&self) -> bool {
        !self.access_token.is_empty() && !self.phone_number_id.is_empty()
    }

    pub fn api_root(&self) -> String {
        format!(
            "https://graph.facebook.com/{}/{}",
            self.api_version, self.phone_number_id
        )
    }
}

#[derive(Debug, Clone)]
pub struct OtpConfig {
    pub ttl_seconds: i64,
    pub max_attempts: i32,
    pub resend_cooldown_seconds: i64,
}

impl Default for OtpConfig {
    fn default() -> Self {
        Self {
            ttl_seconds: 300,
            max_attempts: 5,
            resend_cooldown_seconds: 60,
        }
    }
}

#[derive(Debug, Clone)]
pub struct AppConfig {
    pub server_addr: String,
    pub database_url: String,
    pub media_dir: PathBuf,
    pub media_quota_bytes: i64,
    pub cors_origins: Vec<String>,
    pub whatsapp: WhatsAppConfig,
    pub otp: OtpConfig,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            server_addr: "127.0.0.1:3000".to_string(),
            database_url: DEFAULT_DATABASE_URL.to_string(),
            media_dir: PathBuf::from("uploads"),
            media_quota_bytes: DEFAULT_MEDIA_QUOTA_BYTES,
            cors_origins: DEFAULT_CORS_ORIGINS.split(',').map(str::to_string).collect(),
            whatsapp: WhatsAppConfig {
                access_token: String::new(),
                phone_number_id: String::new(),
                owner_number: String::new(),
                api_version: "v21.0".to_string(),
            },
            otp: OtpConfig::default(),
        }
    }
}

fn env_value(name: &str) -> Option<String> {
    std::env::var(name)
        .ok()
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty())
}

impl AppConfig {
    /// Load the config from `.env` and the process environment.
    pub fn load() -> Result<AppConfig, String> {
        if let Err(err) = dotenvy::dotenv() {
            tracing::debug!(".env not loaded ({err}). Using the process environment.");
        }
        Ok(Self::from_env())
    }

    pub fn from_env() -> AppConfig {
        let defaults = AppConfig::default();
        let server_addr = env_value("SERVER_ADDR").unwrap_or_else(|| {
            let host = env_value("HOST").unwrap_or_else(|| "127.0.0.1".to_string());
            let port = env_value("PORT").unwrap_or_else(|| "3000".to_string());
            format!("{host}:{port}")
        });
        let media_quota_bytes = env_value("MEDIA_QUOTA_BYTES")
            .and_then(|value| value.parse::<i64>().ok())
            .filter(|value| *value > 0)
            .unwrap_or(defaults.media_quota_bytes);
        let cors_origins = env_value("CORS_ORIGINS")
            .map(|raw| {
                raw.split(',')
                    .map(str::trim)
                    .filter(|item| !item.is_empty())
                    .map(str::to_string)
                    .collect::<Vec<_>>()
            })
            .filter(|items| !items.is_empty())
            .unwrap_or(defaults.cors_origins);

        AppConfig {
            server_addr,
            database_url: env_value("DATABASE_URL").unwrap_or(defaults.database_url),
            media_dir: PathBuf::from(env_value("MEDIA_DIR").unwrap_or_else(|| "uploads".to_string())),
            media_quota_bytes,
            cors_origins,
            whatsapp: WhatsAppConfig {
                access_token: env_value("WHATSAPP_ACCESS_TOKEN").unwrap_or_default(),
                phone_number_id: env_value("WHATSAPP_PHONE_NUMBER_ID").unwrap_or_default(),
                owner_number: env_value("WHATSAPP_OWNER_NUMBER").unwrap_or_default(),
                api_version: env_value("WHATSAPP_API_VERSION").unwrap_or_else(|| "v21.0".to_string()),
            },
            otp: OtpConfig {
                ttl_seconds: env_value("OTP_TTL_SECONDS")
                    .and_then(|value| value.parse().ok())
                    .unwrap_or(defaults.otp.ttl_seconds),
                max_attempts: env_value("OTP_MAX_ATTEMPTS")
                    .and_then(|value| value.parse().ok())
                    .unwrap_or(defaults.otp.max_attempts),
                resend_cooldown_seconds: env_value("OTP_RESEND_COOLDOWN_SECONDS")
                    .and_then(|value| value.parse().ok())
                    .unwrap_or(defaults.otp.resend_cooldown_seconds),
            },
        }
    }
}
