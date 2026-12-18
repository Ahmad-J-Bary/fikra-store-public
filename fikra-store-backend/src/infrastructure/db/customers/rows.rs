//! Customer, tier, and merchant-application shapes.

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(FromRow, Serialize, Deserialize)]
pub struct PhoneTier {
    pub phone: String,
    pub tier: String,
}

pub(super) const APPLICATION_COLUMNS: &str = "id, phone, full_name, store_name, business_type, city, expected_quantity, whatsapp, note, status, rejection_reason, created_at, updated_at";

#[derive(FromRow)]
pub struct MerchantApplicationRow {
    pub id: Uuid,
    pub phone: String,
    pub full_name: String,
    pub store_name: String,
    pub business_type: String,
    pub city: String,
    pub expected_quantity: String,
    pub whatsapp: String,
    pub note: String,
    pub status: String,
    pub rejection_reason: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MerchantApplicationDto {
    pub id: String,
    pub phone: String,
    pub full_name: String,
    pub store_name: String,
    pub business_type: String,
    pub city: String,
    pub expected_quantity: String,
    pub whatsapp: String,
    pub note: String,
    pub status: String,
    pub rejection_reason: String,
    pub created_at: String,
    pub updated_at: String,
    pub price_tier: String,
}

impl MerchantApplicationRow {
    pub fn into_dto(self, price_tier: String) -> MerchantApplicationDto {
        MerchantApplicationDto {
            id: self.id.to_string(),
            phone: self.phone,
            full_name: self.full_name,
            store_name: self.store_name,
            business_type: self.business_type,
            city: self.city,
            expected_quantity: self.expected_quantity,
            whatsapp: self.whatsapp,
            note: self.note,
            status: self.status,
            rejection_reason: self.rejection_reason,
            created_at: self.created_at.to_rfc3339(),
            updated_at: self.updated_at.to_rfc3339(),
            price_tier,
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MerchantApplicationState {
    pub application: Option<MerchantApplicationDto>,
    pub price_tier: String,
}

#[derive(FromRow)]
pub struct CustomerRow {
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
pub struct CustomerDto {
    pub id: String,
    pub email: String,
    pub full_name: String,
    pub phone: String,
    pub role: String,
    pub price_tier: String,
    pub is_active: bool,
    pub created_at: String,
}

impl From<CustomerRow> for CustomerDto {
    fn from(row: CustomerRow) -> Self {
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

/// Input for a storefront merchant application.
pub struct NewApplication<'a> {
    pub phone: &'a str,
    pub full_name: &'a str,
    pub store_name: &'a str,
    pub business_type: &'a str,
    pub city: &'a str,
    pub expected_quantity: &'a str,
    pub whatsapp: &'a str,
    pub note: &'a str,
}

