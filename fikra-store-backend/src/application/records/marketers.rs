use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CodeInfo {
    pub code: String,
    pub customer_discount_pct: f64,
}

pub struct CodeLookup {
    pub code: String,
    pub customer_discount_pct: f64,
    pub status: String,
    pub user_active: bool,
    pub code_active: bool,
    pub code_starts_at: Option<DateTime<Utc>>,
    pub code_ends_at: Option<DateTime<Utc>>,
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
    pub personal_discount_pct: f64,
    pub personal_discount_enabled: bool,
    pub code_active: bool,
    pub code_starts_at: Option<String>,
    pub code_ends_at: Option<String>,
    pub created_at: String,
    pub stats: MarketerStats,
    pub orders: Vec<MarketerOrder>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct PayoutDetails {
    #[serde(default)]
    pub number: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PayoutMethod {
    pub k: String,
    #[serde(default)]
    pub details: PayoutDetails,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketerAdminRow {
    pub id: Uuid,
    pub full_name: String,
    pub phone: String,
    pub code: String,
    pub status: String,
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
    pub personal_discount_pct: f64,
    pub personal_discount_enabled: bool,
    pub code_active: bool,
    pub code_starts_at: Option<DateTime<Utc>>,
    pub code_ends_at: Option<DateTime<Utc>>,
    pub instagram: String,
    pub whatsapp: String,
    pub note: String,
    pub channels: Vec<String>,
    pub profile_link: String,
    pub payout_methods: Vec<PayoutMethod>,
    pub payout_fav: String,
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

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DefaultsDto {
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
}

pub struct MarketerRates {
    pub code: String,
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
    pub personal_discount_pct: f64,
    pub personal_discount_enabled: bool,
    pub code_active: bool,
    pub code_starts_at: Option<DateTime<Utc>>,
    pub code_ends_at: Option<DateTime<Utc>>,
}

pub struct ConvertMarketer<'a> {
    pub user_id: Uuid,
    pub instagram: &'a str,
    pub whatsapp: &'a str,
    pub note: &'a str,
    pub channels: &'a str,
    pub profile_link: &'a str,
    pub payout_methods: &'a str,
    pub payout_fav: &'a str,
}
