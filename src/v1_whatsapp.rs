//! Automatic order notifications over WhatsApp.
//!
//! Uses the WhatsApp Cloud API (Meta). Set these variables in `.env`:
//!   WHATSAPP_ACCESS_TOKEN     token of the Meta app
//!   WHATSAPP_PHONE_NUMBER_ID  id of the business phone number
//!   WHATSAPP_OWNER_NUMBER     number that receives the orders, with country code.
//!                             When it is empty the store WhatsApp number from
//!                             the admin settings is used.
//!   WHATSAPP_API_VERSION      Graph API version (default v21.0)
//!
//! When the token or the phone number id is missing, every send call does
//! nothing and returns Ok(false), so orders keep working without WhatsApp.

use sqlx::PgPool;

fn env_value(name: &str) -> Option<String> {
    std::env::var(name)
        .ok()
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty())
}

/// Keeps only the digits, so "+963 947..." becomes "963947...".
pub fn normalize_phone(raw: &str) -> String {
    let digits: String = raw.chars().filter(char::is_ascii_digit).collect();
    match digits.strip_prefix("00") {
        Some(rest) => rest.to_string(),
        None => digits,
    }
}

pub fn is_configured() -> bool {
    env_value("WHATSAPP_ACCESS_TOKEN").is_some()
        && env_value("WHATSAPP_PHONE_NUMBER_ID").is_some()
}

fn api_root() -> String {
    let version = env_value("WHATSAPP_API_VERSION").unwrap_or_else(|| "v21.0".to_string());
    let phone_id = env_value("WHATSAPP_PHONE_NUMBER_ID").unwrap_or_default();
    format!("https://graph.facebook.com/{version}/{phone_id}")
}

/// The owner number: the environment wins, then the store WhatsApp number from the settings.
async fn owner_number(pool: &PgPool) -> Option<String> {
    if let Some(raw) = env_value("WHATSAPP_OWNER_NUMBER") {
        let number = normalize_phone(&raw);
        if number.len() >= 8 {
            return Some(number);
        }
    }
    let saved: Option<String> =
        sqlx::query_scalar("SELECT whatsapp FROM store_branding WHERE id = TRUE")
            .fetch_optional(pool)
            .await
            .ok()
            .flatten();
    saved
        .map(|raw| normalize_phone(&raw))
        .filter(|number| number.len() >= 8)
}

async fn post_message(payload: serde_json::Value) -> Result<(), String> {
    let token = env_value("WHATSAPP_ACCESS_TOKEN").ok_or("WHATSAPP_ACCESS_TOKEN is not set")?;
    let response = reqwest::Client::new()
        .post(format!("{}/messages", api_root()))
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

/// Sends a plain text message to the store owner. `Ok(false)` means WhatsApp is not set up.
pub async fn send_text_to_owner(pool: &PgPool, body: &str) -> Result<bool, String> {
    if !is_configured() {
        return Ok(false);
    }
    let Some(to) = owner_number(pool).await else {
        return Err("No store WhatsApp number is set".to_string());
    };
    post_message(serde_json::json!({
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": to,
        "type": "text",
        "text": { "preview_url": false, "body": body }
    }))
    .await?;
    Ok(true)
}

/// Uploads a PDF file and sends it to the store owner as a document message.
pub async fn send_document_to_owner(
    pool: &PgPool,
    bytes: Vec<u8>,
    file_name: &str,
    caption: &str,
) -> Result<bool, String> {
    if !is_configured() {
        return Ok(false);
    }
    let Some(to) = owner_number(pool).await else {
        return Err("No store WhatsApp number is set".to_string());
    };
    let token = env_value("WHATSAPP_ACCESS_TOKEN").ok_or("WHATSAPP_ACCESS_TOKEN is not set")?;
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
        .post(format!("{}/media", api_root()))
        .bearer_auth(&token)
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

    post_message(serde_json::json!({
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": to,
        "type": "document",
        "document": { "id": media_id, "filename": file_name, "caption": caption }
    }))
    .await?;
    Ok(true)
}
