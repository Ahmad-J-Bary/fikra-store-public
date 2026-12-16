use crate::infrastructure::db::DbPool;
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
    pub half_wholesale_min_qty: i32,
    pub wholesale_min_qty: i32,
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

const COLUMNS: &str = "id, slug, name_ar, name_en, description_ar, description_en, details_ar, details_en, category_slug, price_usd, wholesale_price_usd, half_wholesale_price_usd, half_wholesale_min_qty, wholesale_min_qty, visible_to_retail, visible_to_half, visible_to_wholesale, discount_type, discount_value, availability, status, featured, is_new, hues, image_url, images, video_url, stock, sku, barcode, created_at, updated_at";

/// Same column list, qualified for queries that join the categories table.
const COLUMNS_P: &str = "p.id, p.slug, p.name_ar, p.name_en, p.description_ar, p.description_en, p.details_ar, p.details_en, p.category_slug, p.price_usd, p.wholesale_price_usd, p.half_wholesale_price_usd, p.half_wholesale_min_qty, p.wholesale_min_qty, p.visible_to_retail, p.visible_to_half, p.visible_to_wholesale, p.discount_type, p.discount_value, p.availability, p.status, p.featured, p.is_new, p.hues, p.image_url, p.images, p.video_url, p.stock, p.sku, p.barcode, p.created_at, p.updated_at";

const CATEGORY_COLUMNS: &str =
    "slug, name_ar, name_en, sort_order, active, image_url, visible_to_retail, visible_to_half, visible_to_wholesale";

/// Product column that holds the switch of this tier.
fn product_tier_column(tier: &str) -> &'static str {
    match tier {
        "half" => "p.visible_to_half",
        "wholesale" => "p.visible_to_wholesale",
        _ => "p.visible_to_retail",
    }
}

/// Category column that holds the switch of this tier. Qualified for product joins.
fn category_tier_column(tier: &str) -> &'static str {
    match tier {
        "half" => "c.visible_to_half",
        "wholesale" => "c.visible_to_wholesale",
        _ => "c.visible_to_retail",
    }
}

/// Same switch, unqualified, for queries on the categories table alone.
fn category_own_column(tier: &str) -> &'static str {
    match tier {
        "half" => "visible_to_half",
        "wholesale" => "visible_to_wholesale",
        _ => "visible_to_retail",
    }
}

pub async fn list_products(
    pool: &DbPool,
    all_rows: bool,
    category: Option<&str>,
    search: Option<&str>,
    featured: Option<bool>,
    tier: Option<&str>,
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
            product_tier_column(tier),
            category_tier_column(tier)
        ));
    }
    sql.push_str(" ORDER BY p.created_at DESC");
    sqlx::query_as::<_, ProductRow>(&sql)
        .bind(all_rows)
        .bind(category)
        .bind(search)
        .bind(featured)
        .fetch_all(pool)
        .await
}

pub async fn get_product(
    pool: &DbPool,
    key: &str,
    tier: Option<&str>,
) -> Result<Option<ProductRow>, sqlx::Error> {
    let mut sql = format!(
        "SELECT {COLUMNS_P} FROM products p
         LEFT JOIN categories c ON c.slug = p.category_slug
         WHERE (p.slug = $1 OR p.id::text = $1)"
    );
    if let Some(tier) = tier {
        sql.push_str(&format!(
            " AND ({}) AND (c.slug IS NULL OR (c.active AND {}))",
            product_tier_column(tier),
            category_tier_column(tier)
        ));
    }
    sql.push_str(" LIMIT 1");
    sqlx::query_as::<_, ProductRow>(&sql)
        .bind(key)
        .fetch_optional(pool)
        .await
}

pub async fn list_categories(pool: &DbPool, tier: Option<&str>) -> Result<Vec<CategoryRow>, sqlx::Error> {
    match tier {
        None => {
            sqlx::query_as::<_, CategoryRow>(&format!(
                "SELECT {CATEGORY_COLUMNS} FROM categories ORDER BY sort_order ASC"
            ))
            .fetch_all(pool)
            .await
        }
        Some(tier) => {
            sqlx::query_as::<_, CategoryRow>(&format!(
                "SELECT {CATEGORY_COLUMNS} FROM categories WHERE active AND {} ORDER BY sort_order ASC",
                category_own_column(tier)
            ))
            .fetch_all(pool)
            .await
        }
    }
}

pub async fn delete_category(pool: &DbPool, slug: &str) -> Result<Option<CategoryRow>, sqlx::Error> {
    let mut tx = pool.begin().await?;
    let row = sqlx::query_as::<_, CategoryRow>(&format!(
        "SELECT {CATEGORY_COLUMNS} FROM categories WHERE slug = $1"
    ))
    .bind(slug)
    .fetch_optional(&mut *tx)
    .await?;
    let Some(row) = row else {
        return Ok(None);
    };
    // Its products stay in the store but lose their category.
    sqlx::query("UPDATE products SET category_slug = '' WHERE category_slug = $1")
        .bind(slug)
        .execute(&mut *tx)
        .await?;
    sqlx::query("DELETE FROM categories WHERE slug = $1")
        .bind(slug)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(Some(row))
}

pub struct CategoryInput<'a> {
    pub name_ar: &'a str,
    pub name_en: &'a str,
    pub order: i32,
    pub active: bool,
    pub image: &'a str,
    pub visible_to_retail: bool,
    pub visible_to_half: bool,
    pub visible_to_wholesale: bool,
}

pub async fn upsert_category(
    pool: &DbPool,
    slug: &str,
    input: &CategoryInput<'_>,
) -> Result<CategoryRow, sqlx::Error> {
    sqlx::query_as::<_, CategoryRow>(&format!(
        "INSERT INTO categories (slug, name_ar, name_en, sort_order, active, image_url,
             visible_to_retail, visible_to_half, visible_to_wholesale)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (slug) DO UPDATE SET
             name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en,
             sort_order = EXCLUDED.sort_order, active = EXCLUDED.active,
             image_url = EXCLUDED.image_url,
             visible_to_retail = EXCLUDED.visible_to_retail,
             visible_to_half = EXCLUDED.visible_to_half,
             visible_to_wholesale = EXCLUDED.visible_to_wholesale
         RETURNING {CATEGORY_COLUMNS}"
    ))
    .bind(slug)
    .bind(input.name_ar)
    .bind(input.name_en)
    .bind(input.order)
    .bind(input.active)
    .bind(input.image)
    .bind(input.visible_to_retail)
    .bind(input.visible_to_half)
    .bind(input.visible_to_wholesale)
    .fetch_one(pool)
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
    pub video_url: Option<&'a str>,
    pub stock: i32,
    pub wholesale_price_usd: Option<f64>,
    pub half_wholesale_price_usd: Option<f64>,
    pub half_wholesale_min_qty: i32,
    pub wholesale_min_qty: i32,
    pub visible_to_retail: bool,
    pub visible_to_half: bool,
    pub visible_to_wholesale: bool,
    pub sku: Option<&'a str>,
    pub barcode: Option<&'a str>,
}

fn hues_or_default(hues: &[i32]) -> Vec<i32> {
    if hues.is_empty() { vec![142, 86] } else { hues.to_vec() }
}

pub async fn create_product(pool: &DbPool, input: &ProductInput<'_>) -> Result<ProductRow, sqlx::Error> {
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
            half_wholesale_min_qty, wholesale_min_qty, visible_to_retail, visible_to_half, visible_to_wholesale,
            sku, barcode)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30)",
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
    .bind(input.half_wholesale_min_qty)
    .bind(input.wholesale_min_qty)
    .bind(input.visible_to_retail)
    .bind(input.visible_to_half)
    .bind(input.visible_to_wholesale)
    .bind(input.sku)
    .bind(input.barcode)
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
            half_wholesale_price_usd = $22, half_wholesale_min_qty = $23, wholesale_min_qty = $24,
            visible_to_retail = $25, visible_to_half = $26, visible_to_wholesale = $27,
            sku = $28, barcode = $29,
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
    .bind(input.half_wholesale_min_qty)
    .bind(input.wholesale_min_qty)
    .bind(input.visible_to_retail)
    .bind(input.visible_to_half)
    .bind(input.visible_to_wholesale)
    .bind(input.sku)
    .bind(input.barcode)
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
    let row = sqlx::query_as::<_, ProductRow>(&format!("SELECT {COLUMNS} FROM products WHERE id = $1"))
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
