//! WhatsApp Cloud API (Meta) implementation of the WhatsAppSender port.
//! When the token or the phone number id is missing, sends do nothing.

use crate::application::ports::WhatsAppSender;
use crate::config::WhatsAppConfig;
use async_trait::async_trait;

pub struct MetaWhatsApp {
    config: WhatsAppConfig,
}

impl MetaWhatsApp {
    pub fn new(config: WhatsAppConfig) -> Self {
        Self { config }
    }

    fn token(&self) -> Result<&str, String> {
        if self.config.access_token.is_empty() {
            Err("WHATSAPP_ACCESS_TOKEN is not set".to_string())
        } else {
            Ok(&self.config.access_token)
        }
    }

    async fn post_message(&self, payload: serde_json::Value) -> Result<(), String> {
        let token = self.token()?;
        let response = reqwest::Client::new()
            .post(format!("{}/messages", self.config.api_root()))
            .bearer_auth(token)
            .json(&payload)
            .send()
            .await
            .map_err(|err| format!("Cannot reach the WhatsApp API: {err}"))?;
        let status = response.status();
        if status.is_success() {
            return Ok(());
        }
        let body = response.text().await.unwrap_or_default();
        Err(format!("WhatsApp API returned {status}: {body}"))
    }
}

#[async_trait]
impl WhatsAppSender for MetaWhatsApp {
    fn is_configured(&self) -> bool {
        self.config.is_configured()
    }

    async fn send_text(&self, to: &str, body: &str) -> Result<(), String> {
        self.post_message(serde_json::json!({
            "messaging_product": "whatsapp",
            "recipient_type": "individual",
            "to": to,
            "type": "text",
            "text": { "preview_url": false, "body": body }
        }))
        .await
    }

    async fn send_document(
        &self,
        to: &str,
        bytes: Vec<u8>,
        file_name: &str,
        caption: &str,
    ) -> Result<(), String> {
        let token = self.token()?;
        let client = reqwest::Client::new();
        let part = reqwest::multipart::Part::bytes(bytes)
            .file_name(file_name.to_string())
            .mime_str("application/pdf")
            .map_err(|err| err.to_string())?;
        let form = reqwest::multipart::Form::new()
            .text("messaging_product", "whatsapp")
            .text("type", "application/pdf")
            .part("file", part);
        let response = client
            .post(format!("{}/media", self.config.api_root()))
            .bearer_auth(token)
            .multipart(form)
            .send()
            .await
            .map_err(|err| format!("Cannot reach the WhatsApp API: {err}"))?;
        let status = response.status();
        let text = response.text().await.unwrap_or_default();
        if !status.is_success() {
            return Err(format!("WhatsApp media upload returned {status}: {text}"));
        }
        let media_id = serde_json::from_str::<serde_json::Value>(&text)
            .ok()
            .and_then(|json| json.get("id").and_then(|id| id.as_str()).map(str::to_string))
            .ok_or_else(|| "WhatsApp media upload returned no file id".to_string())?;

        self.post_message(serde_json::json!({
            "messaging_product": "whatsapp",
            "recipient_type": "individual",
            "to": to,
            "type": "document",
            "document": { "id": media_id, "filename": file_name, "caption": caption }
        }))
        .await
    }
}
