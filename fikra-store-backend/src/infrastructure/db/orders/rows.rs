//! Order shapes shared by the queries and the use cases.

use crate::domain::catalog::Localized;
use serde::Serialize;
use uuid::Uuid;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OrderLineDto {
    pub product_id: String,
    pub name: Localized,
    pub unit_usd: f64,
    pub qty: i32,
    pub discount_pct: i32,
    pub color_name: String,
    pub color_hex: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OrderDto {
    pub id: String,
    pub no: String,
    pub customer_id: Option<String>,
    pub customer_name: String,
    pub customer_phone: String,
    pub city: String,
    pub address: String,
    pub note: String,
    pub lines: Vec<OrderLineDto>,
    pub status: String,
    pub payment_status: String,
    pub payment_currency: String,
    pub payment_rate: f64,
    pub payment_method: String,
    pub total_usd: f64,
    pub shipping_usd: f64,
    pub coupon_code: Option<String>,
    pub coupon_discount_usd: f64,
    pub personal_discount_pct: f64,
    pub personal_discount_usd: f64,
    pub marketer_id: Option<String>,
    pub marketer_name: Option<String>,
    pub commission_pct: f64,
    pub commission_usd: f64,
    pub commission_status: String,
    pub created_at: String,
    pub invoice_pdf_token: Option<String>,
    pub invoice_pdf_ready: bool,
}

/// A product row needed to price an incoming order line.
pub struct ProductPick {
    pub id: Uuid,
    pub name_ar: String,
    pub name_en: String,
    pub price_usd: f64,
    pub discount_type: Option<String>,
    pub discount_value: Option<f64>,
    pub availability: String,
    pub wholesale_price_usd: Option<f64>,
    pub half_wholesale_price_usd: Option<f64>,
    pub visible_to_retail: bool,
    pub visible_to_half: bool,
    pub visible_to_wholesale: bool,
    pub category_slug: String,
    pub stock: i32,
    pub colors: String,
}

/// A marketer found by discount code.
pub struct MarketerCode {
    pub user_id: Uuid,
    pub phone: String,
    pub customer_discount_pct: f64,
    pub commission_pct: f64,
    pub status: String,
    pub code_active: bool,
    pub code_starts_at: Option<chrono::DateTime<chrono::Utc>>,
    pub code_ends_at: Option<chrono::DateTime<chrono::Utc>>,
}

pub struct NewOrder<'a> {
    pub order_no: &'a str,
    pub user_id: Option<Uuid>,
    pub customer_name: &'a str,
    pub customer_phone: &'a str,
    pub city: &'a str,
    pub address: &'a str,
    pub note: &'a str,
    pub total_usd: f64,
    pub shipping_usd: f64,
    pub coupon_code: Option<&'a str>,
    pub coupon_discount_usd: f64,
    pub personal_discount_pct: f64,
    pub personal_discount_usd: f64,
    pub marketer_id: Option<Uuid>,
    pub commission_pct: f64,
    pub commission_usd: f64,
    pub commission_status: &'a str,
    pub invoice_pdf_token: &'a str,
    pub payment_currency: &'a str,
    pub payment_rate: f64,
    pub idempotency_key: Option<&'a str>,
}
