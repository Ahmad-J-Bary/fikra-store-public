//! Browser sessions. A session is valid until it expires or the user signs out.
//! The database stores a hash of the token, never the cookie value.

use super::rows::{USER_COLUMNS, UserRow};
use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use uuid::Uuid;

pub async fn insert_session(
    pool: &DbPool,
    token_hash: &str,
    user_id: Uuid,
    expires_at: DateTime<Utc>,
) -> Result<(), sqlx::Error> {
    sqlx::query("INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)")
        .bind(token_hash)
        .bind(user_id)
        .bind(expires_at)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn remove_session(pool: &DbPool, token_hash: &str) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM sessions WHERE token = $1")
        .bind(token_hash)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn delete_other_sessions(
    pool: &DbPool,
    user_id: Uuid,
    keep_token_hash: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM sessions WHERE user_id = $1 AND token <> $2")
        .bind(user_id)
        .bind(keep_token_hash)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn session_user(pool: &DbPool, token_hash: &str) -> Result<Option<UserRow>, sqlx::Error> {
    sqlx::query_as::<_, UserRow>(&format!(
        "SELECT {USER_COLUMNS} FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token = $1 AND s.expires_at > now() AND u.is_active = TRUE"
    ))
    .bind(token_hash)
    .fetch_optional(pool)
    .await
}
