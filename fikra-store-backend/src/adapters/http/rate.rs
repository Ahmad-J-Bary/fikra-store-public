//! Live exchange rate scraped from sp-today.com.
//! Returns the USD to new Syrian pound rate.

use crate::errors::AppError;
use crate::state::AppState;
use axum::routing::get;
use axum::{Json, Router};
use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RateDto {
    pub usd_to_syp: f64,
    pub source: String,
    pub updated_at: String,
}

pub fn router() -> Router<AppState> {
    Router::new().route("/", get(read_rate))
}

async fn read_rate() -> Result<Json<RateDto>, AppError> {
    let client = reqwest::Client::builder()
        .connect_timeout(std::time::Duration::from_secs(10))
        .timeout(std::time::Duration::from_secs(10))
        .build()
        .map_err(|e| AppError::service_unavailable(&e.to_string()))?;
    let body = client
        .get("https://sp-today.com/en/currencies")
        .send()
        .await
        .map_err(|e| AppError::service_unavailable(&e.to_string()))?
        .text()
        .await
        .map_err(|e| AppError::service_unavailable(&e.to_string()))?;
    let rate = parse_usd(&body).ok_or_else(|| {
        AppError::service_unavailable("Could not parse USD rate from sp-today.com")
    })?;
    Ok(Json(RateDto {
        usd_to_syp: rate,
        source: "sp-today.com".to_string(),
        updated_at: chrono::Utc::now().to_rfc3339(),
    }))
}

fn parse_usd(html: &str) -> Option<f64> {
    let idx = html.find("US Dollar")?;
    let chunk = &html[idx..];
    let end = chunk.len().min(260);
    let slice = &chunk[..end];
    // Find the first number with two decimals after "US Dollar".
    let mut i = 0;
    while i < slice.len() {
        if slice.as_bytes()[i].is_ascii_digit() {
            let rest = &slice[i..];
            let mut j = 0;
            let bytes = rest.as_bytes();
            while j < bytes.len() && (bytes[j].is_ascii_digit() || bytes[j] == b'.') {
                j += 1;
            }
            if j >= 4
                && let Ok(v) = rest[..j].parse::<f64>()
                && v >= 10.0
            {
                return Some(v);
            }
        }
        i += 1;
    }
    None
}

#[cfg(test)]
mod tests {
    use super::parse_usd;
    #[test]
    fn extracts_usd() {
        let html = r#"US Dollar</span></div></a></td><td class="px-4 py-4 text-end"><span class=" transition-colors inline-block font-mono font-bold text-lg">154.75<span class="block text-xs font-normal text-[var(--muted)]""#;
        assert_eq!(parse_usd(html), Some(154.75));
    }
}
