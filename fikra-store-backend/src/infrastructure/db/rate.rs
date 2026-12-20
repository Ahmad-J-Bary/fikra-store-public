use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;

#[derive(Debug, Clone, FromRow)]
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

pub async fn read_rate(pool: &DbPool) -> Result<RateRow, sqlx::Error> {
    sqlx::query_as::<_, RateRow>(
        "SELECT usd_to_syp, source, mode, updated_at FROM store_exchange_rate WHERE id = TRUE",
    )
    .fetch_one(pool)
    .await
}

pub async fn save_live_rate(pool: &DbPool, usd_to_syp: f64) -> Result<RateRow, sqlx::Error> {
    sqlx::query_as::<_, RateRow>(
        "INSERT INTO store_exchange_rate (id, usd_to_syp, source, mode, updated_at)
         VALUES (TRUE, $1, 'sp-today.com', 'live', now())
         ON CONFLICT (id) DO UPDATE
           SET usd_to_syp = EXCLUDED.usd_to_syp,
               source = EXCLUDED.source,
               mode = 'live',
               updated_at = now()
         RETURNING usd_to_syp, source, mode, updated_at",
    )
    .bind(usd_to_syp)
    .fetch_one(pool)
    .await
}

pub async fn save_manual_rate(pool: &DbPool, usd_to_syp: f64) -> Result<RateRow, sqlx::Error> {
    sqlx::query_as::<_, RateRow>(
        "INSERT INTO store_exchange_rate (id, usd_to_syp, source, mode, updated_at)
         VALUES (TRUE, $1, 'manual', 'manual', now())
         ON CONFLICT (id) DO UPDATE
           SET usd_to_syp = EXCLUDED.usd_to_syp,
               source = EXCLUDED.source,
               mode = 'manual',
               updated_at = now()
         RETURNING usd_to_syp, source, mode, updated_at",
    )
    .bind(usd_to_syp)
    .fetch_one(pool)
    .await
}
