use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Clone, Serialize, Deserialize)]
pub struct PhoneTier {
    pub phone: String,
    pub tier: String,
}

#[derive(Clone)]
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
