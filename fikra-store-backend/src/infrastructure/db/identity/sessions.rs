//! Browser sessions. A session is valid until it expires or the user signs out.

use super::rows::{UserRow, USER_COLUMNS};
use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use uuid::Uuid;

pub async fn insert_session(
    pool: &DbPool,
    token: &str,
    user_id: Uuid,
    expires_at: DateTime<Utc>,
) -> Result<(), sqlx::Error> {
    sqlx::query("INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)")
        .bind(token)
        .bind(user_id)
        .bind(expires_at)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn remove_session(pool: &DbPool, token: &str) -> Result<(), sqlx::Error> {
    sqlx::query("DELETE FROM sessions WHERE token = $1")
        .bind(token)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn session_user(pool: &DbPool, token: &str) -> Result<Option<UserRow>, sqlx::Error> {
    sqlx::query_as::<_, UserRow>(&format!(
        "SELECT {USER_COLUMNS} FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token = $1 AND s.expires_at > now() AND u.is_active = TRUE"
    ))
    .bind(token)
    .fetch_optional(pool)
    .await
}

