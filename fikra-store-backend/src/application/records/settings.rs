use serde::{Deserialize, Serialize};

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BrandingDto {
    pub store_name: String,
    pub logo_url: Option<String>,
    /// The store WhatsApp number. It also receives the automatic order notifications.
    pub whatsapp: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeliveryCityDto {
    pub id: String,
    pub name: String,
    pub shipping_usd: f64,
    pub active: bool,
    pub sort_order: i32,
}

#[derive(Deserialize)]
pub struct BrandingInput {
    pub store_name: String,
    #[serde(default)]
    pub logo_url: Option<String>,
    /// Missing keeps the saved number.
    #[serde(default)]
    pub whatsapp: Option<String>,
}
