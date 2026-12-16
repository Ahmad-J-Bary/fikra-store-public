use crate::infrastructure::db::DbPool;
use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UserRow {
    pub id: Uuid,
    pub email: String,
    pub full_name: String,
    pub phone: String,
    pub role: String,
    pub is_active: bool,
    /// retail, half or wholesale. The admin grants wholesale access.
    pub price_tier: String,
}

#[derive(FromRow)]
pub struct AdminUserRow {
    pub id: Uuid,
    pub email: String,
    pub full_name: String,
    pub phone: String,
    pub role: String,
    pub price_tier: String,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AdminUserResponse {
    pub id: String,
    pub email: String,
    pub full_name: String,
    pub phone: String,
    pub role: String,
    pub price_tier: String,
    pub is_active: bool,
    pub created_at: String,
}

impl From<AdminUserRow> for AdminUserResponse {
    fn from(row: AdminUserRow) -> Self {
        Self {
            id: row.id.to_string(),
            email: row.email,
            full_name: row.full_name,
            phone: row.phone,
            role: row.role,
            price_tier: row.price_tier,
            is_active: row.is_active,
            created_at: row.created_at.to_rfc3339(),
        }
    }
}

const USER_COLUMNS: &str = "u.id, u.email, u.full_name, u.phone, u.role, u.is_active, u.price_tier";

pub async fn find_credentials(pool: &DbPool, email: &str) -> Result<Option<(Uuid, String)>, sqlx::Error> {
    sqlx::query_as("SELECT id, password_hash FROM users WHERE email = $1")
        .bind(email)
        .fetch_optional(pool)
        .await
}

pub async fn email_taken(pool: &DbPool, email: &str) -> Result<bool, sqlx::Error> {
    let found: Option<Uuid> = sqlx::query_scalar("SELECT id FROM users WHERE email = $1")
        .bind(email)
        .fetch_optional(pool)
        .await?;
    Ok(found.is_some())
}

pub async fn insert_user(
    pool: &DbPool,
    id: Uuid,
    email: &str,
    password_hash: &str,
    full_name: &str,
    phone: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query("INSERT INTO users (id, email, password_hash, full_name, phone) VALUES ($1,$2,$3,$4,$5)")
        .bind(id)
        .bind(email)
        .bind(password_hash)
        .bind(full_name)
        .bind(phone)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn load_user(pool: &DbPool, id: Uuid) -> Result<UserRow, sqlx::Error> {
    sqlx::query_as::<_, UserRow>(
        "SELECT id, email, full_name, phone, role, is_active, price_tier FROM users WHERE id = $1",
    )
    .bind(id)
    .fetch_one(pool)
    .await
}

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

pub async fn list_users(pool: &DbPool) -> Result<Vec<AdminUserResponse>, sqlx::Error> {
    let rows = sqlx::query_as::<_, AdminUserRow>(
        "SELECT id, email, full_name, phone, role, price_tier, is_active, created_at
         FROM users ORDER BY created_at DESC",
    )
    .fetch_all(pool)
    .await?;
    Ok(rows.into_iter().map(AdminUserResponse::from).collect())
}

/// Find a customer account by phone digits, or create one for a verified phone.
/// Used by checkout OTP: the customer has no password.
pub async fn upsert_customer_by_phone(
    pool: &DbPool,
    phone_digits: &str,
    full_name: &str,
) -> Result<UserRow, sqlx::Error> {
    let existing = sqlx::query_as::<_, UserRow>(&format!(
        "SELECT {USER_COLUMNS} FROM users u
         WHERE u.role = 'customer' AND u.is_active = TRUE
           AND regexp_replace(u.phone, '[^0-9]', '', 'g') = $1
         ORDER BY u.created_at LIMIT 1"
    ))
    .bind(phone_digits)
    .fetch_optional(pool)
    .await?;
    if let Some(user) = existing {
        return Ok(user);
    }
    let id = Uuid::new_v4();
    let email = format!("{phone_digits}@customer.fikra.local");
    sqlx::query(
        "INSERT INTO users (id, email, password_hash, full_name, phone, role)
         VALUES ($1, $2, '!no-login', $3, $4, 'customer')
         ON CONFLICT (email) DO NOTHING",
    )
    .bind(id)
    .bind(&email)
    .bind(full_name)
    .bind(phone_digits)
    .execute(pool)
    .await?;
    sqlx::query_as::<_, UserRow>(&format!(
        "SELECT {USER_COLUMNS} FROM users u WHERE u.email = $1"
    ))
    .bind(&email)
    .fetch_one(pool)
    .await
}
