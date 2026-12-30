//! AppConfig reads every environment variable in one place.
//! No other module calls `std::env::var`.

use std::fmt;
use std::path::PathBuf;

const DEFAULT_MEDIA_QUOTA_BYTES: i64 = 5 * 1024 * 1024 * 1024;
const DEFAULT_CORS_ORIGINS: &str = "http://127.0.0.1:8080,http://localhost:8080,http://127.0.0.1:8090,http://localhost:8090,http://127.0.0.1:8091,http://localhost:8091,http://127.0.0.1:5173,http://localhost:5173";
const DEFAULT_SMTP_HOST: &str = "smtp.gmail.com";
const DEFAULT_SMTP_PORT: u16 = 587;
const DEFAULT_PUBLIC_STORE_URL: &str = "http://127.0.0.1:8090";

#[derive(Clone)]
pub struct WhatsAppConfig {
    pub access_token: String,
    pub phone_number_id: String,
    pub owner_number: String,
    pub api_version: String,
}

impl fmt::Debug for WhatsAppConfig {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("WhatsAppConfig")
            .field("access_token", &"<redacted>")
            .field("phone_number_id", &self.phone_number_id)
            .field("owner_number", &self.owner_number)
            .field("api_version", &self.api_version)
            .finish()
    }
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

#[derive(Clone)]
pub struct MailConfig {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub pass: String,
    pub from: String,
}

impl fmt::Debug for MailConfig {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("MailConfig")
            .field("host", &self.host)
            .field("port", &self.port)
            .field("user", &self.user)
            .field("pass", &"<redacted>")
            .field("from", &self.from)
            .finish()
    }
}

impl MailConfig {
    pub fn is_configured(&self) -> bool {
        !self.user.is_empty() && !self.pass.is_empty() && !self.from.is_empty()
    }
}

#[derive(Clone)]
pub struct AppConfig {
    pub server_addr: String,
    pub database_url: String,
    pub media_dir: PathBuf,
    pub media_quota_bytes: i64,
    pub cors_origins: Vec<String>,
    pub whatsapp: WhatsAppConfig,
    pub mail: MailConfig,
    pub public_store_url: String,
    pub app_env: String,
    pub cookie_secure: bool,
    pub admin_email: String,
    pub admin_password: String,
}

impl fmt::Debug for AppConfig {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("AppConfig")
            .field("server_addr", &self.server_addr)
            .field("database_url", &"<redacted>")
            .field("media_dir", &self.media_dir)
            .field("media_quota_bytes", &self.media_quota_bytes)
            .field("cors_origins", &self.cors_origins)
            .field("whatsapp", &self.whatsapp)
            .field("mail", &self.mail)
            .field("public_store_url", &self.public_store_url)
            .field("app_env", &self.app_env)
            .field("cookie_secure", &self.cookie_secure)
            .field("admin_email", &self.admin_email)
            .field("admin_password", &"<redacted>")
            .finish()
    }
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            server_addr: "127.0.0.1:3000".to_string(),
            database_url: String::new(),
            media_dir: PathBuf::from("uploads"),
            media_quota_bytes: DEFAULT_MEDIA_QUOTA_BYTES,
            cors_origins: DEFAULT_CORS_ORIGINS
                .split(',')
                .map(str::to_string)
                .collect(),
            whatsapp: WhatsAppConfig {
                access_token: String::new(),
                phone_number_id: String::new(),
                owner_number: String::new(),
                api_version: "v21.0".to_string(),
            },
            mail: MailConfig {
                host: DEFAULT_SMTP_HOST.to_string(),
                port: DEFAULT_SMTP_PORT,
                user: String::new(),
                pass: String::new(),
                from: String::new(),
            },
            public_store_url: DEFAULT_PUBLIC_STORE_URL.to_string(),
            app_env: "development".to_string(),
            cookie_secure: false,
            admin_email: "admin@fikra.store".to_string(),
            admin_password: String::new(),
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
        // shortcut: override stale shell DATABASE_URL in dev, remove if you rely on exported env instead
        let loaded = if env_value("APP_ENV")
            .map(|v| v.eq_ignore_ascii_case("development"))
            .unwrap_or(true)
        {
            dotenvy::dotenv_override()
        } else {
            dotenvy::dotenv()
        };
        if let Err(err) = loaded {
            tracing::debug!(".env not loaded ({err}). Using the process environment.");
        }
        let config = Self::from_env();
        if config.database_url.is_empty() {
            return Err("DATABASE_URL is required".to_string());
        }
        if config.is_production() && !config.whatsapp.is_configured() {
            return Err(
                "APP_ENV=production requires WhatsApp Cloud API credentials so order messages can be sent"
                    .to_string(),
            );
        }
        Ok(config)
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
        let app_env = env_value("APP_ENV").unwrap_or(defaults.app_env);
        let cookie_secure = env_value("COOKIE_SECURE")
            .map(|value| value == "1" || value.eq_ignore_ascii_case("true"))
            .unwrap_or(app_env.eq_ignore_ascii_case("production"));
        let smtp_port = env_value("SMTP_PORT")
            .and_then(|value| value.parse::<u16>().ok())
            .filter(|value| *value > 0)
            .unwrap_or(defaults.mail.port);

        AppConfig {
            server_addr,
            database_url: env_value("DATABASE_URL").unwrap_or_default(),
            media_dir: PathBuf::from(
                env_value("MEDIA_DIR").unwrap_or_else(|| "uploads".to_string()),
            ),
            media_quota_bytes,
            cors_origins,
            whatsapp: WhatsAppConfig {
                access_token: env_value("WHATSAPP_ACCESS_TOKEN").unwrap_or_default(),
                phone_number_id: env_value("WHATSAPP_PHONE_NUMBER_ID").unwrap_or_default(),
                owner_number: env_value("WHATSAPP_OWNER_NUMBER").unwrap_or_default(),
                api_version: env_value("WHATSAPP_API_VERSION")
                    .unwrap_or_else(|| "v21.0".to_string()),
            },
            mail: MailConfig {
                host: env_value("SMTP_HOST").unwrap_or(defaults.mail.host),
                port: smtp_port,
                user: env_value("SMTP_USER").unwrap_or_default(),
                pass: env_value("SMTP_PASS").unwrap_or_default(),
                from: env_value("SMTP_FROM").unwrap_or_default(),
            },
            public_store_url: env_value("PUBLIC_STORE_URL")
                .unwrap_or(defaults.public_store_url)
                .trim_end_matches('/')
                .to_string(),
            app_env,
            cookie_secure,
            admin_email: env_value("ADMIN_EMAIL").unwrap_or(defaults.admin_email),
            admin_password: env_value("ADMIN_PASSWORD").unwrap_or_default(),
        }
    }

    pub fn is_production(&self) -> bool {
        self.app_env.eq_ignore_ascii_case("production")
    }

    /// Local development may return the reset link when SMTP cannot send it.
    /// Production never returns the link.
    pub fn expose_reset_link(&self) -> bool {
        !self.is_production() && !self.mail.is_configured()
    }
}

#[cfg(test)]
mod tests {
    use super::AppConfig;

    #[test]
    fn production_never_returns_the_reset_link() {
        let config = AppConfig {
            app_env: "production".to_string(),
            ..AppConfig::default()
        };
        assert!(!config.expose_reset_link());
        let configured = AppConfig {
            app_env: "production".to_string(),
            mail: super::MailConfig {
                host: "smtp.gmail.com".to_string(),
                port: 587,
                user: "store@example.test".to_string(),
                pass: "app-pass".to_string(),
                from: "store@example.test".to_string(),
            },
            ..AppConfig::default()
        };
        assert!(!configured.expose_reset_link());
    }

    #[test]
    fn local_dev_without_smtp_may_return_the_reset_link() {
        let config = AppConfig::default();
        assert!(config.expose_reset_link());
    }

    #[test]
    fn debug_hides_secrets() {
        let config = AppConfig {
            database_url: "postgres://user:db-pass@localhost/db".to_string(),
            admin_password: "admin-pass-value".to_string(),
            whatsapp: super::WhatsAppConfig {
                access_token: "wa-token-value".to_string(),
                phone_number_id: String::new(),
                owner_number: String::new(),
                api_version: "v21.0".to_string(),
            },
            mail: super::MailConfig {
                host: "smtp.gmail.com".to_string(),
                port: 587,
                user: "store@example.test".to_string(),
                pass: "smtp-pass-value".to_string(),
                from: "store@example.test".to_string(),
            },
            ..AppConfig::default()
        };
        let printed = format!("{config:?}");
        assert!(!printed.contains("db-pass"));
        assert!(!printed.contains("admin-pass-value"));
        assert!(!printed.contains("wa-token-value"));
        assert!(!printed.contains("smtp-pass-value"));
        assert!(printed.contains("<redacted>"));
    }
}
