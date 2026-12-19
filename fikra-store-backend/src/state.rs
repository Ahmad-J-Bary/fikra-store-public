use crate::application::ports::{FileStorage, OtpProvider, WhatsAppSender};
use crate::config::AppConfig;
use crate::errors::AppError;
use crate::infrastructure::db::DbPool;
use crate::infrastructure::media::DiskStorage;
use crate::infrastructure::otp::{LogOtpProvider, WhatsAppOtpProvider};
use crate::infrastructure::rate_limit::RateLimiter;
use crate::infrastructure::whatsapp::MetaWhatsApp;
use std::sync::Arc;

/// Shared state for all handlers. The database is optional so the API can run
/// before PostgreSQL is up (for example during local setup).
#[derive(Clone)]
pub struct AppState {
    pub pool: Option<DbPool>,
    pub config: Arc<AppConfig>,
    pub whatsapp: Arc<dyn WhatsAppSender>,
    pub otp: Arc<dyn OtpProvider>,
    pub storage: Arc<dyn FileStorage>,
    pub limits: Arc<RateLimiter>,
}

impl AppState {
    pub fn new(pool: Option<DbPool>, config: AppConfig) -> Self {
        let whatsapp = Arc::new(MetaWhatsApp::new(config.whatsapp.clone()));
        // Use the WhatsApp port for OTP when Meta Cloud API is configured.
        // Local development without credentials shows the code in the login form.
        let otp: Arc<dyn OtpProvider> = if config.whatsapp.is_configured() {
            Arc::new(WhatsAppOtpProvider::new(whatsapp.clone()))
        } else {
            Arc::new(LogOtpProvider)
        };
        let storage = Arc::new(DiskStorage::new(
            config.media_dir.clone(),
            config.media_quota_bytes,
        ));
        Self {
            pool,
            config: Arc::new(config),
            whatsapp,
            otp,
            storage,
            limits: Arc::new(RateLimiter::new()),
        }
    }

    pub fn db(&self) -> Result<&DbPool, AppError> {
        self.pool
            .as_ref()
            .ok_or_else(|| AppError::service_unavailable("Database is not available"))
    }
}
