//! Customer account list and profile edits.

use super::rows::{CustomerDto, CustomerRow};
use crate::infrastructure::db::DbPool;
use uuid::Uuid;

pub async fn list_customers(
    pool: &DbPool,
    limit: i64,
    offset: i64,
) -> Result<Vec<CustomerDto>, sqlx::Error> {
    let rows = sqlx::query_as::<_, CustomerRow>(
        "SELECT id, email, full_name, phone, role, price_tier, is_active, created_at
         FROM users WHERE role = 'customer' ORDER BY created_at DESC
         LIMIT $1 OFFSET $2",
    )
    .bind(limit)
    .bind(offset)
    .fetch_all(pool)
    .await?;
    Ok(rows.into_iter().map(CustomerDto::from).collect())
}

pub async fn update_profile(
    pool: &DbPool,
    id: Uuid,
    full_name: Option<&str>,
    phone: Option<&str>,
    display_currency: Option<&str>,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE users
         SET full_name = COALESCE($1, full_name),
             phone = COALESCE($2, phone),
             display_currency = COALESCE($3, display_currency)
         WHERE id = $4",
    )
    .bind(full_name)
    .bind(phone)
    .bind(display_currency)
    .bind(id)
    .execute(pool)
    .await?;
    Ok(())
}
