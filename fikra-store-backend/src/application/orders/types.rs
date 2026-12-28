//! Request and response shapes for the order use cases.

use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
pub struct CreateOrderItem {
    pub product_id: String,
    pub qty: i32,
    /// Optional product color chosen in the cart.
    #[serde(default)]
    pub color_id: Option<String>,
}

#[derive(Deserialize)]
pub struct CreateOrderRequest {
    pub items: Vec<CreateOrderItem>,
    pub name: String,
    pub phone: String,
    pub city: String,
    pub address: String,
    #[serde(default)]
    pub note: String,
    #[serde(default)]
    pub discount_code: Option<String>,
    /// Optional total the client shows the customer. The server rejects a mismatch with 409.
    #[serde(default)]
    pub expected_total: Option<f64>,
    /// USD or SYP. Missing values stay USD so older clients keep working.
    #[serde(default = "default_payment_currency")]
    pub payment_currency: String,
}

fn default_payment_currency() -> String {
    "USD".to_string()
}

#[derive(Deserialize)]
pub struct StatusRequest {
    pub status: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PaymentRequest {
    pub payment_status: String,
}

#[derive(Deserialize)]
pub struct WhatsAppPdfRequest {
    /// The order PDF as base64, with or without the data URL prefix.
    pub pdf_base64: String,
    #[serde(default)]
    pub file_name: Option<String>,
    /// The message the customer confirms the order with. It becomes the PDF caption.
    #[serde(default)]
    pub message: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WhatsAppPdfResult {
    pub sent: bool,
    /// False when the server has no WhatsApp credentials yet.
    pub configured: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

pub(crate) fn to_f64(value: Decimal) -> f64 {
    use rust_decimal::prelude::ToPrimitive;
    value.to_f64().unwrap_or(0.0)
}
