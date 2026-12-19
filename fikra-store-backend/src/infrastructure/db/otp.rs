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
pub async fn latest_challenge(
    pool: &DbPool,
    phone: &str,
) -> Result<Option<OtpChallenge>, sqlx::Error> {
    sqlx::query_as::<_, OtpChallenge>(
        "SELECT id, code_hash, attempts, expires_at, consumed_at, created_at
         FROM otp_challenges WHERE phone = $1
         ORDER BY created_at DESC LIMIT 1",
    )
    .bind(phone)
    .fetch_optional(pool)
    .await
}

pub async fn count_recent(pool: &DbPool, phone: &str) -> Result<i64, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT COUNT(*) FROM otp_challenges
         WHERE phone = $1 AND created_at > now() - interval '1 hour'",
    )
    .bind(phone)
    .fetch_one(pool)
    .await
}

/// Lock this phone, enforce cooldown and the hourly cap, then insert one challenge.
pub async fn issue_challenge(
    pool: &DbPool,
    id: Uuid,
    phone: &str,
    code_hash: &str,
    expires_at: DateTime<Utc>,
    cooldown_seconds: i64,
    max_per_hour: i32,
) -> Result<(), IssueError> {
    let mut tx = pool.begin().await?;
    sqlx::query("SELECT pg_advisory_xact_lock(hashtext($1))")
        .bind(phone)
        .execute(&mut *tx)
        .await?;

    let latest: Option<DateTime<Utc>> = sqlx::query_scalar(
        "SELECT created_at FROM otp_challenges WHERE phone = $1 ORDER BY created_at DESC LIMIT 1",
    )
    .bind(phone)
    .fetch_optional(&mut *tx)
    .await?;
    if let Some(created_at) = latest
        && created_at + chrono::Duration::seconds(cooldown_seconds) > Utc::now()
    {
        return Err(IssueError::Cooldown);
    }

    let recent: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM otp_challenges
         WHERE phone = $1 AND created_at > now() - interval '1 hour'",
    )
    .bind(phone)
    .fetch_one(&mut *tx)
    .await?;
    if recent >= i64::from(max_per_hour) {
        return Err(IssueError::HourlyCap);
    }

    sqlx::query(
        "UPDATE otp_challenges SET consumed_at = now()
         WHERE phone = $1 AND consumed_at IS NULL",
    )
    .bind(phone)
    .execute(&mut *tx)
    .await?;

    sqlx::query(
        "INSERT INTO otp_challenges (id, phone, code_hash, expires_at) VALUES ($1,$2,$3,$4)",
    )
    .bind(id)
    .bind(phone)
    .bind(code_hash)
    .bind(expires_at)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(())
}

pub async fn delete_challenge(pool: &DbPool, id: Uuid) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM otp_challenges WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

/// Count one attempt if the challenge is still open and under the cap.
pub async fn take_attempt(
    pool: &DbPool,
    id: Uuid,
    max_attempts: i32,
) -> Result<Option<OtpChallenge>, sqlx::Error> {
    sqlx::query_as::<_, OtpChallenge>(
        "UPDATE otp_challenges
         SET attempts = attempts + 1
         WHERE id = $1
           AND consumed_at IS NULL
           AND expires_at > now()
           AND attempts < $2
         RETURNING id, code_hash, attempts, expires_at, consumed_at, created_at",
    )
    .bind(id)
    .bind(max_attempts)
    .fetch_optional(pool)
    .await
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

#[derive(Debug)]
pub enum IssueError {
    Cooldown,
    HourlyCap,
    Database(sqlx::Error),
}

impl From<sqlx::Error> for IssueError {
    fn from(err: sqlx::Error) -> Self {
        IssueError::Database(err)
    }
}
