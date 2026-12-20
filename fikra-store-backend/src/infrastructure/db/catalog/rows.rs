//! Catalog rows and the SQL column lists shared by the queries.

use chrono::{DateTime, Utc};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(FromRow)]
pub struct ProductRow {
    pub id: Uuid,
    pub slug: String,
    pub name_ar: String,
    pub name_en: String,
    pub description_ar: String,
    pub description_en: String,
    pub details_ar: String,
    pub details_en: String,
    pub category_slug: String,
    pub price_usd: f64,
    pub wholesale_price_usd: Option<f64>,
    pub half_wholesale_price_usd: Option<f64>,
    pub visible_to_retail: bool,
    pub visible_to_half: bool,
    pub visible_to_wholesale: bool,
    pub discount_type: Option<String>,
    pub discount_value: Option<f64>,
    pub availability: String,
    pub status: String,
    pub featured: bool,
    pub is_new: bool,
    pub hues: Vec<i32>,
    pub image_url: String,
    pub images: Vec<String>,
    pub colors: String,
    pub video_url: Option<String>,
    pub stock: i32,
    pub sku: Option<String>,
    pub barcode: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(FromRow)]
pub struct CategoryRow {
    pub slug: String,
    pub name_ar: String,
    pub name_en: String,
    pub sort_order: i32,
    pub active: bool,
    pub image_url: String,
    pub visible_to_retail: bool,
    pub visible_to_half: bool,
    pub visible_to_wholesale: bool,
}

pub(super) const COLUMNS: &str = "id, slug, name_ar, name_en, description_ar, description_en, details_ar, details_en, category_slug, price_usd, wholesale_price_usd, half_wholesale_price_usd, visible_to_retail, visible_to_half, visible_to_wholesale, discount_type, discount_value, availability, status, featured, is_new, hues, image_url, images, colors, video_url, stock, sku, barcode, created_at, updated_at";

/// Same column list, qualified for queries that join the categories table.
pub(super) const COLUMNS_P: &str = "p.id, p.slug, p.name_ar, p.name_en, p.description_ar, p.description_en, p.details_ar, p.details_en, p.category_slug, p.price_usd, p.wholesale_price_usd, p.half_wholesale_price_usd, p.visible_to_retail, p.visible_to_half, p.visible_to_wholesale, p.discount_type, p.discount_value, p.availability, p.status, p.featured, p.is_new, p.hues, p.image_url, p.images, p.colors, p.video_url, p.stock, p.sku, p.barcode, p.created_at, p.updated_at";

pub(super) const CATEGORY_COLUMNS: &str = "slug, name_ar, name_en, sort_order, active, image_url, visible_to_retail, visible_to_half, visible_to_wholesale";

/// A product is offered to this tier. Merchant tiers also need their own price.
pub(super) fn product_tier_offer(tier: &str) -> &'static str {
    match tier {
        "half" => "p.visible_to_half AND p.half_wholesale_price_usd > 0",
        "wholesale" => "p.visible_to_wholesale AND p.wholesale_price_usd > 0",
        _ => "p.visible_to_retail",
    }
}

/// Category column that holds the switch of this tier. Qualified for product joins.
pub(super) fn category_tier_column(tier: &str) -> &'static str {
    match tier {
        "half" => "c.visible_to_half",
        "wholesale" => "c.visible_to_wholesale",
        _ => "c.visible_to_retail",
    }
}

/// Same switch, unqualified, for queries on the categories table alone.
pub(super) fn category_own_column(tier: &str) -> &'static str {
    match tier {
        "half" => "visible_to_half",
        "wholesale" => "visible_to_wholesale",
        _ => "visible_to_retail",
    }
}
