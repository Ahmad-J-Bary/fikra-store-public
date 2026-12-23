//! JSON shapes for products and categories.

use crate::application::records::{CategoryRow, ProductRow};
use crate::domain::catalog::Localized;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize)]
pub struct DiscountDto {
    #[serde(rename = "type")]
    pub kind: String,
    pub value: f64,
}

#[derive(Serialize, Deserialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct ProductColorDto {
    #[serde(default)]
    pub id: String,
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub hex: Option<String>,
    #[serde(default)]
    pub image: Option<String>,
}

/// Accepts #rgb or #rrggbb. Empty values mean no color code.
pub(super) fn valid_hex_color(value: &str) -> bool {
    let rest = match value.strip_prefix('#') {
        Some(rest) => rest,
        None => return false,
    };
    (rest.len() == 3 || rest.len() == 6) && rest.chars().all(|c| c.is_ascii_hexdigit())
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProductDto {
    pub id: String,
    pub slug: String,
    pub name: Localized,
    pub description: Localized,
    pub details: Localized,
    pub category: String,
    pub price_usd: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub wholesale_price_usd: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub half_wholesale_price_usd: Option<f64>,
    pub visible_to_retail: bool,
    pub visible_to_half: bool,
    pub visible_to_wholesale: bool,
    pub discount: Option<DiscountDto>,
    pub availability: String,
    pub status: String,
    pub featured: bool,
    pub is_new: bool,
    pub hues: Vec<i32>,
    pub image_url: String,
    pub images: Vec<String>,
    pub colors: Vec<ProductColorDto>,
    pub video_url: Option<String>,
    pub stock: i32,
    pub sku: Option<String>,
    pub barcode: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

impl ProductDto {
    /// A merchant receives only the price of their own tier. Retail receives neither.
    /// Retail discounts stay off merchant catalog responses.
    pub fn for_audience(
        row: ProductRow,
        audience: crate::application::catalog::PriceAudience,
    ) -> Self {
        use crate::application::catalog::PriceAudience;
        let mut dto = Self::from(row);
        match audience {
            PriceAudience::Admin => {}
            PriceAudience::Half => {
                dto.wholesale_price_usd = None;
                dto.discount = None;
            }
            PriceAudience::Wholesale => {
                dto.half_wholesale_price_usd = None;
                dto.discount = None;
            }
            PriceAudience::Retail => {
                dto.wholesale_price_usd = None;
                dto.half_wholesale_price_usd = None;
            }
        }
        dto
    }
}

impl From<ProductRow> for ProductDto {
    fn from(row: ProductRow) -> Self {
        Self {
            id: row.id.to_string(),
            slug: row.slug,
            name: Localized {
                ar: row.name_ar,
                en: row.name_en,
            },
            description: Localized {
                ar: row.description_ar,
                en: row.description_en,
            },
            details: Localized {
                ar: row.details_ar,
                en: row.details_en,
            },
            category: row.category_slug,
            price_usd: row.price_usd,
            wholesale_price_usd: row.wholesale_price_usd,
            half_wholesale_price_usd: row.half_wholesale_price_usd,
            visible_to_retail: row.visible_to_retail,
            visible_to_half: row.visible_to_half,
            visible_to_wholesale: row.visible_to_wholesale,
            discount: match (row.discount_type, row.discount_value) {
                (Some(kind), Some(value)) => Some(DiscountDto { kind, value }),
                _ => None,
            },
            availability: row.availability,
            status: row.status,
            featured: row.featured,
            is_new: row.is_new,
            hues: row.hues,
            image_url: row.image_url.clone(),
            images: if row.images.is_empty() && !row.image_url.is_empty() {
                vec![row.image_url]
            } else {
                row.images
            },
            colors: serde_json::from_str::<Vec<ProductColorDto>>(&row.colors).unwrap_or_default(),
            video_url: row.video_url,
            stock: row.stock,
            sku: row.sku,
            barcode: row.barcode,
            created_at: row.created_at.to_rfc3339(),
            updated_at: row.updated_at.to_rfc3339(),
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CategoryDto {
    pub slug: String,
    pub name: Localized,
    pub active: bool,
    pub order: i32,
    pub image: String,
    pub visible_to_retail: bool,
    pub visible_to_half: bool,
    pub visible_to_wholesale: bool,
}

impl From<CategoryRow> for CategoryDto {
    fn from(row: CategoryRow) -> Self {
        Self {
            slug: row.slug,
            name: Localized {
                ar: row.name_ar,
                en: row.name_en,
            },
            active: row.active,
            order: row.sort_order,
            image: row.image_url,
            visible_to_retail: row.visible_to_retail,
            visible_to_half: row.visible_to_half,
            visible_to_wholesale: row.visible_to_wholesale,
        }
    }
}

#[derive(Deserialize)]
pub struct ProductQuery {
    pub category: Option<String>,
    pub search: Option<String>,
    pub featured: Option<bool>,
    pub include_drafts: Option<bool>,
    /// retail, half or wholesale. Used for guests; a signed-in user keeps the tier the admin set.
    pub tier: Option<String>,
    /// The customer phone. The API looks up the type the admin set for it.
    pub phone: Option<String>,
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

#[derive(Deserialize)]
pub struct CategoryQuery {
    pub tier: Option<String>,
    pub phone: Option<String>,
    pub include_hidden: Option<bool>,
}

#[derive(Deserialize)]
pub struct SaveProductRequest {
    pub name_ar: String,
    pub name_en: String,
    pub category: String,
    pub price_usd: f64,
    #[serde(default)]
    pub wholesale_price_usd: Option<f64>,
    #[serde(default)]
    pub half_wholesale_price_usd: Option<f64>,
    #[serde(default)]
    pub visible_to_retail: Option<bool>,
    #[serde(default)]
    pub visible_to_half: Option<bool>,
    #[serde(default)]
    pub visible_to_wholesale: Option<bool>,
    #[serde(default)]
    pub description_ar: String,
    #[serde(default)]
    pub description_en: String,
    #[serde(default)]
    pub details_ar: String,
    #[serde(default)]
    pub details_en: String,
    #[serde(default)]
    pub stock: i32,
    #[serde(default)]
    pub hues: Vec<i32>,
    #[serde(default)]
    pub images: Vec<String>,
    #[serde(default)]
    pub colors: Vec<ProductColorDto>,
    #[serde(default, deserialize_with = "empty_string_as_none")]
    pub video_url: Option<String>,
    #[serde(default)]
    pub discount: Option<DiscountDto>,
    #[serde(default)]
    pub availability: Option<String>,
    #[serde(default)]
    pub status: Option<String>,
    #[serde(default)]
    pub featured: Option<bool>,
    #[serde(default)]
    pub is_new: Option<bool>,
    #[serde(default, deserialize_with = "empty_string_as_none")]
    pub sku: Option<String>,
    #[serde(default, deserialize_with = "empty_string_as_none")]
    pub barcode: Option<String>,
}

#[derive(Deserialize)]
pub struct ReorderCategoriesRequest {
    pub slugs: Vec<String>,
}

#[derive(Deserialize)]
pub struct SaveCategoryRequest {
    pub name_ar: String,
    pub name_en: String,
    #[serde(default)]
    pub active: Option<bool>,
    #[serde(default)]
    pub image: Option<String>,
    #[serde(default)]
    pub order: Option<i32>,
    #[serde(default)]
    pub visible_to_retail: Option<bool>,
    #[serde(default)]
    pub visible_to_half: Option<bool>,
    #[serde(default)]
    pub visible_to_wholesale: Option<bool>,
}

fn empty_string_as_none<'de, D>(deserializer: D) -> Result<Option<String>, D::Error>
where
    D: serde::Deserializer<'de>,
{
    let value = Option::<String>::deserialize(deserializer)?;
    Ok(value.filter(|text| !text.trim().is_empty()))
}
