//! Store the USD sell rate and serve the last saved value to the shop.

use crate::application::records::RateDto;
use crate::errors::AppError;
use crate::state::AppState;

const SOURCE_URL: &str = "https://sp-today.com/en/currencies";

/// Read the stored rate. Fetch and save a sell rate only when none is stored yet.
pub async fn read_rate(state: &AppState) -> Result<RateDto, AppError> {
    let row = state.store.read_rate().await?;
    if let Some(dto) = row.clone().into_dto() {
        return Ok(dto);
    }
    refresh_live_rate(state)
        .await?
        .ok_or_else(|| AppError::service_unavailable("No stored USD sell rate is available yet"))
}

/// Fetch the sell rate and store it when the shop is in live mode.
/// A failed fetch leaves the last stored value unchanged.
pub async fn refresh_live_rate(state: &AppState) -> Result<Option<RateDto>, AppError> {
    let current = state.store.read_rate().await?;
    if current.mode == "manual" {
        return Ok(current.into_dto());
    }
    match state.rates.fetch_usd_sell_rate().await {
        Ok(rate) => {
            let saved = state.store.save_live_rate(rate).await?;
            saved
                .into_dto()
                .map(Some)
                .ok_or_else(|| AppError::service_unavailable("Stored USD sell rate is not valid"))
        }
        Err(err) => {
            if current.into_dto().is_some() {
                tracing::warn!("Keeping the last stored USD sell rate: {err}");
                Ok(state.store.read_rate().await?.into_dto())
            } else {
                Err(err)
            }
        }
    }
}

/// Force a live refresh from the sell column, even if the admin was on a manual rate.
pub async fn refresh_from_source(state: &AppState) -> Result<RateDto, AppError> {
    let rate = state.rates.fetch_usd_sell_rate().await?;
    state
        .store
        .save_live_rate(rate)
        .await?
        .into_dto()
        .ok_or_else(|| AppError::service_unavailable("Stored USD sell rate is not valid"))
}

pub async fn save_manual_rate(state: &AppState, usd_to_syp: f64) -> Result<RateDto, AppError> {
    if !usd_to_syp.is_finite() || usd_to_syp <= 0.0 {
        return Err(AppError::validation_error(
            "Exchange rate must be greater than zero",
        ));
    }
    state
        .store
        .save_manual_rate(usd_to_syp)
        .await?
        .into_dto()
        .ok_or_else(|| AppError::validation_error("Exchange rate must be greater than zero"))
}

pub async fn fetch_usd_sell_rate() -> Result<f64, AppError> {
    let client = reqwest::Client::builder()
        .connect_timeout(std::time::Duration::from_secs(10))
        .timeout(std::time::Duration::from_secs(10))
        .build()
        .map_err(|e| AppError::service_unavailable(&e.to_string()))?;
    let body = client
        .get(SOURCE_URL)
        .send()
        .await
        .map_err(|e| AppError::service_unavailable(&e.to_string()))?
        .text()
        .await
        .map_err(|e| AppError::service_unavailable(&e.to_string()))?;
    parse_usd_sell(&body).ok_or_else(|| {
        AppError::service_unavailable("Could not parse USD sell rate from sp-today.com")
    })
}

/// sp-today lists buy first, then sell. Storefront prices use the sell column.
pub fn parse_usd_sell(html: &str) -> Option<f64> {
    let idx = html
        .find("US Dollar")
        .or_else(|| html.find("دولار أمريكي"))?;
    let chunk = &html[idx..];
    let slice = &chunk[..chunk.len().min(900)];
    let mut rates = Vec::new();
    let bytes = slice.as_bytes();
    let mut i = 0;
    while i < bytes.len() && rates.len() < 2 {
        if bytes[i].is_ascii_digit() {
            let start = i;
            while i < bytes.len() && (bytes[i].is_ascii_digit() || bytes[i] == b'.') {
                i += 1;
            }
            let token = &slice[start..i];
            if token.contains('.')
                && let Ok(value) = token.parse::<f64>()
                && value >= 10.0
            {
                rates.push(value);
            }
            continue;
        }
        i += 1;
    }
    rates.get(1).copied()
}

#[cfg(test)]
mod tests {
    use super::parse_usd_sell;

    #[test]
    fn extracts_usd_sell_not_buy() {
        let html = r#"US Dollar</span></div></a></td><td class="px-4 py-4 text-end"><span class=" transition-colors inline-block font-mono font-bold text-lg">147.00<span class="block text-xs font-normal text-[var(--muted)] leading-tight">14,700 old</span></span></td><td class="px-4 py-4 text-end"><span class=" transition-colors inline-block font-mono font-bold text-lg">149.00<span class="block text-xs font-normal text-[var(--muted)] leading-tight">14,900 old</span></span></td>"#;
        assert_eq!(parse_usd_sell(html), Some(149.00));
    }
}
