//! Product queries: list, read, create, update, and delete.

use super::rows::{COLUMNS, COLUMNS_P, ProductRow, category_tier_column, product_tier_offer};
use crate::infrastructure::db::DbPool;
use uuid::Uuid;

#[allow(clippy::too_many_arguments)]
pub async fn list_products(
    pool: &DbPool,
    all_rows: bool,
    category: Option<&str>,
    search: Option<&str>,
    featured: Option<bool>,
    tier: Option<&str>,
    limit: i64,
    offset: i64,
) -> Result<Vec<ProductRow>, sqlx::Error> {
    let mut sql = format!(
        "SELECT {COLUMNS_P} FROM products p
         LEFT JOIN categories c ON c.slug = p.category_slug
         WHERE ($1::bool OR p.status = 'active')
           AND ($2::text IS NULL OR p.category_slug = $2)
           AND ($3::text IS NULL OR p.name_ar ILIKE '%' || $3 || '%' OR p.name_en ILIKE '%' || $3 || '%')
           AND ($4::bool IS NULL OR p.featured = $4)"
    );
    if let Some(tier) = tier {
        // A hidden category hides every product inside it.
        sql.push_str(&format!(
            " AND ({}) AND (c.slug IS NULL OR (c.active AND {}))",
            product_tier_offer(tier),
            category_tier_column(tier)
        ));
    }
    sql.push_str(" ORDER BY p.created_at DESC LIMIT $5 OFFSET $6");
    sqlx::query_as::<_, ProductRow>(&sql)
        .bind(all_rows)
        .bind(category)
        .bind(search)
        .bind(featured)
        .bind(limit)
        .bind(offset)
        .fetch_all(pool)
        .await
}

pub async fn get_product(
    pool: &DbPool,
    key: &str,
    tier: Option<&str>,
    all_rows: bool,
) -> Result<Option<ProductRow>, sqlx::Error> {
    let mut sql = format!(
        "SELECT {COLUMNS_P} FROM products p
         LEFT JOIN categories c ON c.slug = p.category_slug
         WHERE (p.slug = $1 OR p.id::text = $1)
           AND ($2::bool OR p.status = 'active')"
    );
    if let Some(tier) = tier {
        sql.push_str(&format!(
            " AND ({}) AND (c.slug IS NULL OR (c.active AND {}))",
            product_tier_offer(tier),
            category_tier_column(tier)
        ));
    }
    sql.push_str(" LIMIT 1");
    sqlx::query_as::<_, ProductRow>(&sql)
        .bind(key)
        .bind(all_rows)
        .fetch_optional(pool)
        .await
}

pub struct ProductInput<'a> {
    pub name_ar: &'a str,
    pub name_en: &'a str,
    pub description_ar: &'a str,
    pub description_en: &'a str,
    pub details_ar: &'a str,
    pub details_en: &'a str,
    pub category: &'a str,
    pub price_usd: f64,
    pub discount: Option<(&'a str, f64)>,
    pub availability: Option<&'a str>,
    pub status: Option<&'a str>,
    pub featured: Option<bool>,
    pub is_new: Option<bool>,
    pub hues: &'a [i32],
    pub images: &'a [String],
    pub colors: String,
    pub video_url: Option<&'a str>,
    pub stock: i32,
    pub wholesale_price_usd: Option<f64>,
    pub half_wholesale_price_usd: Option<f64>,
    pub visible_to_retail: bool,
    pub visible_to_half: bool,
    pub visible_to_wholesale: bool,
    pub sku: Option<&'a str>,
    pub barcode: Option<&'a str>,
}

fn hues_or_default(hues: &[i32]) -> Vec<i32> {
    if hues.is_empty() {
        vec![142, 86]
    } else {
        hues.to_vec()
    }
}

pub async fn create_product(
    pool: &DbPool,
    input: &ProductInput<'_>,
) -> Result<ProductRow, sqlx::Error> {
    let slug = format!(
        "{}-{}",
        input
            .name_en
            .to_lowercase()
            .chars()
            .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
            .collect::<String>()
            .split('-')
            .filter(|part| !part.is_empty())
            .collect::<Vec<_>>()
            .join("-"),
        &Uuid::new_v4().to_string()[..6]
    );
    let id = Uuid::new_v4();
    sqlx::query(
        "INSERT INTO products (id, slug, name_ar, name_en, description_ar, description_en, details_ar, details_en,
            category_slug, price_usd, discount_type, discount_value, availability, status, featured, is_new,
            hues, image_url, images, video_url, stock, wholesale_price_usd, half_wholesale_price_usd,
            visible_to_retail, visible_to_half, visible_to_wholesale,
            sku, barcode, colors)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29)",
    )
    .bind(id)
    .bind(&slug)
    .bind(input.name_ar)
    .bind(input.name_en)
    .bind(input.description_ar)
    .bind(input.description_en)
    .bind(input.details_ar)
    .bind(input.details_en)
    .bind(input.category)
    .bind(input.price_usd)
    .bind(input.discount.map(|(kind, _)| kind))
    .bind(input.discount.map(|(_, value)| value))
    .bind(input.availability.unwrap_or("available"))
    .bind(input.status.unwrap_or("draft"))
    .bind(input.featured.unwrap_or(false))
    .bind(input.is_new.unwrap_or(true))
    .bind(hues_or_default(input.hues))
    .bind(input.images.first().cloned().unwrap_or_default())
    .bind(input.images)
    .bind(input.video_url)
    .bind(input.stock)
    .bind(input.wholesale_price_usd)
    .bind(input.half_wholesale_price_usd)
    .bind(input.visible_to_retail)
    .bind(input.visible_to_half)
    .bind(input.visible_to_wholesale)
    .bind(input.sku)
    .bind(input.barcode)
    .bind(input.colors.as_str())
    .execute(pool)
    .await?;
    sqlx::query_as::<_, ProductRow>(&format!("SELECT {COLUMNS} FROM products WHERE id = $1"))
        .bind(id)
        .fetch_one(pool)
        .await
}

pub async fn update_product(
    pool: &DbPool,
    id: Uuid,
    input: &ProductInput<'_>,
) -> Result<Option<ProductRow>, sqlx::Error> {
    let result = sqlx::query(
        "UPDATE products SET
            name_ar = $2, name_en = $3, description_ar = $4, description_en = $5,
            details_ar = $6, details_en = $7, category_slug = $8, price_usd = $9,
            discount_type = $10, discount_value = $11, availability = COALESCE($12, availability),
            status = COALESCE($13, status), featured = COALESCE($14, featured),
            is_new = COALESCE($15, is_new), hues = $16, image_url = $17,
            images = $18, video_url = $19, stock = $20, wholesale_price_usd = $21,
            half_wholesale_price_usd = $22,
            visible_to_retail = $23, visible_to_half = $24, visible_to_wholesale = $25,
            sku = $26, barcode = $27, colors = $28,
            updated_at = now()
         WHERE id = $1",
    )
    .bind(id)
    .bind(input.name_ar)
    .bind(input.name_en)
    .bind(input.description_ar)
    .bind(input.description_en)
    .bind(input.details_ar)
    .bind(input.details_en)
    .bind(input.category)
    .bind(input.price_usd)
    .bind(input.discount.map(|(kind, _)| kind))
    .bind(input.discount.map(|(_, value)| value))
    .bind(input.availability)
    .bind(input.status)
    .bind(input.featured)
    .bind(input.is_new)
    .bind(hues_or_default(input.hues))
    .bind(input.images.first().cloned().unwrap_or_default())
    .bind(input.images)
    .bind(input.video_url)
    .bind(input.stock)
    .bind(input.wholesale_price_usd)
    .bind(input.half_wholesale_price_usd)
    .bind(input.visible_to_retail)
    .bind(input.visible_to_half)
    .bind(input.visible_to_wholesale)
    .bind(input.sku)
    .bind(input.barcode)
    .bind(input.colors.as_str())
    .execute(pool)
    .await?;
    if result.rows_affected() == 0 {
        return Ok(None);
    }
    sqlx::query_as::<_, ProductRow>(&format!("SELECT {COLUMNS} FROM products WHERE id = $1"))
        .bind(id)
        .fetch_optional(pool)
        .await
}

pub async fn delete_product(pool: &DbPool, id: Uuid) -> Result<Option<ProductRow>, sqlx::Error> {
    let mut tx = pool.begin().await?;
    let row =
        sqlx::query_as::<_, ProductRow>(&format!("SELECT {COLUMNS} FROM products WHERE id = $1"))
            .bind(id)
            .fetch_optional(&mut *tx)
            .await?;
    let Some(row) = row else {
        return Ok(None);
    };
    sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(id)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(Some(row))
}
