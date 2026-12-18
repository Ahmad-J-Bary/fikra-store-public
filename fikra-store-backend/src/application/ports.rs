use async_trait::async_trait;
use std::path::PathBuf;

/// Sends WhatsApp messages to one phone number. Implemented by the Meta Cloud API adapter.
#[async_trait]
pub trait WhatsAppSender: Send + Sync {
    fn is_configured(&self) -> bool;
    async fn send_text(&self, to: &str, body: &str) -> Result<(), String>;
    async fn send_document(
        &self,
        to: &str,
        bytes: Vec<u8>,
        file_name: &str,
        caption: &str,
    ) -> Result<(), String>;
}

/// Delivers a one-time code to a phone number.
#[async_trait]
pub trait OtpProvider: Send + Sync {
    async fn send(&self, phone: &str, code: &str) -> Result<(), String>;
}

/// Stores uploaded media files. Implemented by the local disk adapter.
pub trait FileStorage: Send + Sync {
    fn media_dir(&self) -> PathBuf;
    fn quota_bytes(&self) -> i64;
}
