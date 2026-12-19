//! User rows shared by account queries and sessions.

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
    /// USD or SYP. The signed-in customer chooses this in the profile.
    pub display_currency: String,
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

pub(super) const USER_COLUMNS: &str =
    "u.id, u.email, u.full_name, u.phone, u.role, u.is_active, u.price_tier, u.display_currency";
