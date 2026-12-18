use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(FromRow, Debug, Clone)]
pub struct OtpChallenge {
    pub id: Uuid,
    pub code_hash: String,
    pub attempts: i32,
    pub expires_at: DateTime<Utc>,
    pub consumed_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

/// The newest challenge for a phone number.
pub async fn latest_challenge(pool: &DbPool, phone: &str) -> Result<Option<OtpChallenge>, sqlx::Error> {
    sqlx::query_as::<_, OtpChallenge>(
        "SELECT id, code_hash, attempts, expires_at, consumed_at, created_at
         FROM otp_challenges WHERE phone = $1
         ORDER BY created_at DESC LIMIT 1",
    )
    .bind(phone)
    .fetch_optional(pool)
    .await
}

pub async fn insert_challenge(
    pool: &DbPool,
    id: Uuid,
    phone: &str,
    code_hash: &str,
    expires_at: DateTime<Utc>,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO otp_challenges (id, phone, code_hash, expires_at) VALUES ($1,$2,$3,$4)",
    )
    .bind(id)
    .bind(phone)
    .bind(code_hash)
    .bind(expires_at)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn increment_attempts(pool: &DbPool, id: Uuid) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

/// Mark a challenge consumed. Returns true only for the first caller.
pub async fn consume(pool: &DbPool, id: Uuid) -> Result<bool, sqlx::Error> {
    let affected = sqlx::query(
        "UPDATE otp_challenges SET consumed_at = now() WHERE id = $1 AND consumed_at IS NULL",
    )
    .bind(id)
    .execute(pool)
    .await?
    .rows_affected();
    Ok(affected == 1)
}
