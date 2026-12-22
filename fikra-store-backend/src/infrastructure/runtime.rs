//! Runtime adapters for clock, passwords, tokens, mail, rates, and request caps.

use crate::application::ports::{
    Clock, MailSender, PasswordHasher, RateLimiterPort, RateSource, TokenHasher,
};
use crate::config::MailConfig;
use crate::errors::AppError;
use crate::infrastructure::mail;
use crate::infrastructure::rate_limit::RateLimiter;
use crate::infrastructure::security;
use async_trait::async_trait;
use chrono::{DateTime, Utc};

pub struct SystemClock;

impl Clock for SystemClock {
    fn now(&self) -> DateTime<Utc> {
        Utc::now()
    }
}

pub struct ArgonPasswords;

#[async_trait]
impl PasswordHasher for ArgonPasswords {
    fn length_ok(&self, password: &str) -> bool {
        security::password_length_ok(password)
    }

    fn max_len(&self) -> usize {
        security::PASSWORD_MAX_LEN
    }

    async fn hash(&self, secret: String) -> Result<String, String> {
        security::hash_secret_async(secret).await
    }

    async fn verify(&self, secret: String, hash: String) -> bool {
        security::verify_secret_async(secret, hash).await
    }
}

pub struct ShaTokens;

impl TokenHasher for ShaTokens {
    fn hash_token(&self, token: &str) -> String {
        security::hash_token(token)
    }
}

pub struct SmtpMail {
    config: MailConfig,
}

impl SmtpMail {
    pub fn new(config: MailConfig) -> Self {
        Self { config }
    }
}

#[async_trait]
impl MailSender for SmtpMail {
    fn is_configured(&self) -> bool {
        self.config.is_configured()
    }

    async fn send_password_reset(&self, to: &str, reset_url: &str) -> Result<(), String> {
        mail::send_password_reset(&self.config, to, reset_url).await
    }
}

pub struct SpTodayRates;

#[async_trait]
impl RateSource for SpTodayRates {
    async fn fetch_usd_sell_rate(&self) -> Result<f64, AppError> {
        crate::application::rate::fetch_usd_sell_rate().await
    }
}

impl RateLimiterPort for RateLimiter {
    fn allow(&self, key: &str, max: u32, window: std::time::Duration) -> bool {
        RateLimiter::allow(self, key, max, window)
    }
}
