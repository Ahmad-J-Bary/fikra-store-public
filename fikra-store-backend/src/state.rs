use crate::application::ports::{
    Clock, FileStorage, MailSender, PasswordHasher, RateLimiterPort, RateSource, Store,
    TokenHasher, WhatsAppSender,
};
use crate::config::AppConfig;
use crate::errors::AppError;
use crate::infrastructure::db::DbPool;
use crate::infrastructure::media::DiskStorage;
use crate::infrastructure::rate_limit::RateLimiter;
use crate::infrastructure::runtime::{
    ArgonPasswords, ShaTokens, SmtpMail, SpTodayRates, SystemClock,
};
use crate::infrastructure::store::PgStore;
use crate::infrastructure::whatsapp::MetaWhatsApp;
use std::sync::Arc;

/// Shared state for all handlers. The database is optional so the API can run
/// before PostgreSQL is up (for example during local setup).
#[derive(Clone)]
pub struct AppState {
    pub pool: Option<DbPool>,
    pub config: Arc<AppConfig>,
    pub store: Arc<dyn Store>,
    pub clock: Arc<dyn Clock>,
    pub passwords: Arc<dyn PasswordHasher>,
    pub tokens: Arc<dyn TokenHasher>,
    pub mail: Arc<dyn MailSender>,
    pub rates: Arc<dyn RateSource>,
    pub whatsapp: Arc<dyn WhatsAppSender>,
    pub storage: Arc<dyn FileStorage>,
    pub limits: Arc<dyn RateLimiterPort>,
}

impl AppState {
    pub fn new(pool: Option<DbPool>, config: AppConfig) -> Self {
        let whatsapp = Arc::new(MetaWhatsApp::new(config.whatsapp.clone()));
        let storage = Arc::new(DiskStorage::new(
            config.media_dir.clone(),
            config.media_quota_bytes,
        ));
        let mail = Arc::new(SmtpMail::new(config.mail.clone()));
        Self {
            store: Arc::new(PgStore::new(pool.clone())),
            pool,
            config: Arc::new(config),
            clock: Arc::new(SystemClock),
            passwords: Arc::new(ArgonPasswords),
            tokens: Arc::new(ShaTokens),
            mail,
            rates: Arc::new(SpTodayRates),
            whatsapp,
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
