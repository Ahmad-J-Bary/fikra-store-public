//! Marketer shapes for the storefront account and the admin screens.

use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CodeInfo {
    pub code: String,
    pub customer_discount_pct: f64,
}

#[derive(Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct MarketerStats {
    pub orders_count: i64,
    pub orders_total_usd: f64,
    pub pending_usd: f64,
    pub earned_usd: f64,
    pub paid_usd: f64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketerOrder {
    pub no: String,
    pub created_at: String,
    pub status: String,
    pub total_usd: f64,
    pub coupon_discount_usd: f64,
    pub commission_usd: f64,
    pub commission_status: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketerMe {
    pub id: String,
    pub full_name: String,
    pub phone: String,
    pub code: String,
    pub status: String,
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
    pub created_at: String,
    pub stats: MarketerStats,
    pub orders: Vec<MarketerOrder>,
}

#[derive(FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketerAdminRow {
    pub id: Uuid,
    pub full_name: String,
    pub phone: String,
    pub code: String,
    pub status: String,
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
    pub instagram: String,
    pub whatsapp: String,
    pub note: String,
    pub created_at: DateTime<Utc>,
    pub orders_count: i64,
    pub orders_total_usd: f64,
    pub pending_usd: f64,
    pub earned_usd: f64,
    pub paid_usd: f64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketerAdminOrder {
    pub no: String,
    pub created_at: String,
    pub status: String,
    pub customer_name: String,
    pub total_usd: f64,
    pub coupon_discount_usd: f64,
    pub commission_usd: f64,
    pub commission_status: String,
    pub commission_paid_at: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketerAdminDetail {
    #[serde(flatten)]
    pub marketer: MarketerAdminRow,
    pub orders: Vec<MarketerAdminOrder>,
}

#[derive(FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DefaultsDto {
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
}

pub struct NewMarketer<'a> {
    pub id: Uuid,
    pub email: &'a str,
    pub password_hash: &'a str,
    pub full_name: &'a str,
    pub phone: &'a str,
    pub instagram: &'a str,
    pub whatsapp: &'a str,
    pub note: &'a str,
}
