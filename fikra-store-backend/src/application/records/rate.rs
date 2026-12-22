use chrono::{DateTime, Utc};
use serde::Serialize;

#[derive(Debug, Clone)]
pub struct RateRow {
    pub usd_to_syp: Option<f64>,
    pub source: String,
    pub mode: String,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RateDto {
    pub usd_to_syp: f64,
    pub source: String,
    pub mode: String,
    pub updated_at: String,
}

impl RateRow {
    pub fn into_dto(self) -> Option<RateDto> {
        let usd_to_syp = self
            .usd_to_syp
            .filter(|value| value.is_finite() && *value > 0.0)?;
        Some(RateDto {
            usd_to_syp,
            source: self.source,
            mode: self.mode,
            updated_at: self.updated_at.to_rfc3339(),
        })
    }
}
