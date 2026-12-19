//! Customer and admin account queries.

use super::rows::{AdminUserResponse, AdminUserRow, USER_COLUMNS, UserRow};
use crate::infrastructure::db::DbPool;
use uuid::Uuid;

pub async fn find_credentials(
    pool: &DbPool,
    email: &str,
) -> Result<Option<(Uuid, String)>, sqlx::Error> {
    sqlx::query_as("SELECT id, password_hash FROM users WHERE email = $1 AND is_active = TRUE")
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
    sqlx::query(
        "INSERT INTO users (id, email, password_hash, full_name, phone) VALUES ($1,$2,$3,$4,$5)",
    )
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
        "SELECT id, email, full_name, phone, role, is_active, price_tier, display_currency FROM users WHERE id = $1",
    )
    .bind(id)
    .fetch_one(pool)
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
