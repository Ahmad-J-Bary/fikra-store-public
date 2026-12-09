//! Live exchange rate scraped from sp-today.com.
//! Returns the USD to new Syrian pound rate.

use axum::Json;
use axum::Router;
use axum::routing::get;
use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RateDto {
    pub usd_to_syp: f64,
    pub source: String,
    pub updated_at: String,
}

pub fn router() -> Router<crate::state::AppState> {
    Router::new().route("/", get(read_rate))
}

async fn read_rate() -> Result<Json<RateDto>, crate::errors::AppError> {
    let body = reqwest::get("https://sp-today.com/en/currencies")
        .await
        .map_err(|e| crate::errors::AppError::service_unavailable(&e.to_string()))?
        .text()
        .await
        .map_err(|e| crate::errors::AppError::service_unavailable(&e.to_string()))?;

    // The USD row looks like: US Dollar</span>...</td><td ...>154.75<...
    let rate = parse_usd(&body).ok_or_else(|| {
        crate::errors::AppError::service_unavailable("Could not parse USD rate from sp-today.com")
    })?;

    let updated_at = chrono::Utc::now().to_rfc3339();
    Ok(Json(RateDto {
        usd_to_syp: rate,
        source: "sp-today.com".to_string(),
        updated_at,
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
        // look for a digit
        if slice.as_bytes()[i].is_ascii_digit() {
            // try to parse a float starting here
            let rest = &slice[i..];
            // collect digits, dot
            let mut j = 0;
            let bytes = rest.as_bytes();
            while j < bytes.len()
                && (bytes[j].is_ascii_digit() || bytes[j] == b'.')
            {
                j += 1;
            }
            if j >= 4 {
                if let Ok(v) = rest[..j].parse::<f64>() {
                    // ensure it looks like a rate (>= 10)
                    if v >= 10.0 {
                        return Some(v);
                    }
                }
            }
            i += 1;
        } else {
            i += 1;
        }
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
