use crate::auth::{current_admin, optional_user};
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::{Path, Query, State};
use axum::http::HeaderMap;
use axum::routing::{get, post, put};
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Serialize, Clone)]
pub struct Localized {
    pub ar: String,
    pub en: String,
}

#[derive(Serialize, Deserialize)]
pub struct DiscountDto {
    #[serde(rename = "type")]
    pub kind: String,
    pub value: f64,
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
    pub wholesale_price_usd: Option<f64>,
    pub half_wholesale_price_usd: Option<f64>,
    pub half_wholesale_min_qty: i32,
    pub wholesale_min_qty: i32,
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
    pub video_url: Option<String>,
    pub stock: i32,
    pub sku: Option<String>,
    pub barcode: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(FromRow)]
struct ProductRow {
    id: Uuid,
    slug: String,
    name_ar: String,
    name_en: String,
    description_ar: String,
    description_en: String,
    details_ar: String,
    details_en: String,
    category_slug: String,
    price_usd: f64,
    wholesale_price_usd: Option<f64>,
    half_wholesale_price_usd: Option<f64>,
    half_wholesale_min_qty: i32,
    wholesale_min_qty: i32,
    visible_to_retail: bool,
    visible_to_half: bool,
    visible_to_wholesale: bool,
    discount_type: Option<String>,
    discount_value: Option<f64>,
    availability: String,
    status: String,
    featured: bool,
    is_new: bool,
    hues: Vec<i32>,
    image_url: String,
    images: Vec<String>,
    video_url: Option<String>,
    stock: i32,
    sku: Option<String>,
    barcode: Option<String>,
    created_at: DateTime<Utc>,
    updated_at: DateTime<Utc>,
}

const COLUMNS: &str = "id, slug, name_ar, name_en, description_ar, description_en, details_ar, details_en, category_slug, price_usd, wholesale_price_usd, half_wholesale_price_usd, half_wholesale_min_qty, wholesale_min_qty, visible_to_retail, visible_to_half, visible_to_wholesale, discount_type, discount_value, availability, status, featured, is_new, hues, image_url, images, video_url, stock, sku, barcode, created_at, updated_at";

/// Same column list, qualified for queries that join the categories table.
const COLUMNS_P: &str = "p.id, p.slug, p.name_ar, p.name_en, p.description_ar, p.description_en, p.details_ar, p.details_en, p.category_slug, p.price_usd, p.wholesale_price_usd, p.half_wholesale_price_usd, p.half_wholesale_min_qty, p.wholesale_min_qty, p.visible_to_retail, p.visible_to_half, p.visible_to_wholesale, p.discount_type, p.discount_value, p.availability, p.status, p.featured, p.is_new, p.hues, p.image_url, p.images, p.video_url, p.stock, p.sku, p.barcode, p.created_at, p.updated_at";

impl From<ProductRow> for ProductDto {
    fn from(row: ProductRow) -> Self {
        Self {
            id: row.id.to_string(),
            slug: row.slug,
            name: Localized { ar: row.name_ar, en: row.name_en },
            description: Localized { ar: row.description_ar, en: row.description_en },
            details: Localized { ar: row.details_ar, en: row.details_en },
            category: row.category_slug,
            price_usd: row.price_usd,
            wholesale_price_usd: row.wholesale_price_usd,
            half_wholesale_price_usd: row.half_wholesale_price_usd,
            half_wholesale_min_qty: row.half_wholesale_min_qty,
            wholesale_min_qty: row.wholesale_min_qty,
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
            video_url: row.video_url,
            stock: row.stock,
            sku: row.sku,
            barcode: row.barcode,
            created_at: row.created_at.to_rfc3339(),
            updated_at: row.updated_at.to_rfc3339(),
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

#[derive(FromRow)]
struct CategoryRow {
    slug: String,
    name_ar: String,
    name_en: String,
    sort_order: i32,
    active: bool,
    image_url: String,
    visible_to_retail: bool,
    visible_to_half: bool,
    visible_to_wholesale: bool,
}

const CATEGORY_COLUMNS: &str =
    "slug, name_ar, name_en, sort_order, active, image_url, visible_to_retail, visible_to_half, visible_to_wholesale";

impl From<CategoryRow> for CategoryDto {
    fn from(row: CategoryRow) -> Self {
        Self {
            slug: row.slug,
            name: Localized { ar: row.name_ar, en: row.name_en },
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
pub struct CategoryQuery {
    pub tier: Option<String>,
    pub phone: Option<String>,
    pub include_hidden: Option<bool>,
}

fn known_tier(tier: Option<&str>) -> String {
    match tier.unwrap_or("retail") {
        "half" => "half".to_string(),
        "wholesale" => "wholesale".to_string(),
        _ => "retail".to_string(),
    }
}

/// The customer type this request is filtered by. `None` means no filter (admin).
async fn requested_tier(
    state: &AppState,
    user: Option<&crate::auth::UserRow>,
    phone: Option<&str>,
    tier: Option<&str>,
) -> Result<Option<String>, AppError> {
    match user {
        Some(row) if row.role == "admin" => Ok(None),
        Some(row) => Ok(Some(row.price_tier.clone())),
        None => match phone.map(str::trim).filter(|value| !value.is_empty()) {
            // The server decides, so a visitor cannot pick a cheaper type for themselves.
            Some(phone) => Ok(Some(crate::v1_customers::tier_for_phone(state, phone).await?)),
            None => Ok(Some(known_tier(tier))),
        },
    }
}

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
    pub half_wholesale_min_qty: Option<i32>,
    #[serde(default)]
    pub wholesale_min_qty: Option<i32>,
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
    /// Optional product code. An empty string is stored as NULL.
    #[serde(default, deserialize_with = "empty_string_as_none")]
    pub sku: Option<String>,
    /// Optional barcode. An empty string is stored as NULL.
    #[serde(default, deserialize_with = "empty_string_as_none")]
    pub barcode: Option<String>,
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

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_products))
        .route("/categories", get(list_categories))
        .route("/:id", get(get_product).put(update_product).delete(delete_product))
        .route("/", post(create_product))
}

/// Admin category screens: every category, with its visibility switches.
pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_all_categories))
        .route("/:slug", put(save_category).delete(delete_category))
}

async fn list_products(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<ProductQuery>,
) -> Result<Json<Vec<ProductDto>>, AppError> {
    let pool = state.db()?;
    let user = optional_user(&state, &headers).await?;
    let tier = requested_tier(
        &state,
        user.as_ref(),
        query.phone.as_deref(),
        query.tier.as_deref(),
    )
    .await?;
    // The admin panel needs the draft rows; the storefront sees active rows only.
    let all_rows = query.include_drafts.unwrap_or(false) || user.as_ref().is_some_and(|u| u.role == "admin");

    let mut sql = format!(
        "SELECT {COLUMNS_P} FROM products p
         LEFT JOIN categories c ON c.slug = p.category_slug
         WHERE ($1::bool OR p.status = 'active')
           AND ($2::text IS NULL OR p.category_slug = $2)
           AND ($3::text IS NULL OR p.name_ar ILIKE '%' || $3 || '%' OR p.name_en ILIKE '%' || $3 || '%')
           AND ($4::bool IS NULL OR p.featured = $4)"
    );
    if let Some(tier) = tier.as_deref() {
        // A hidden category hides every product inside it.
        sql.push_str(&format!(
            " AND ({}) AND (c.slug IS NULL OR (c.active AND {}))",
            product_tier_column(tier),
            category_tier_column(tier)
        ));
    }
    sql.push_str(" ORDER BY p.created_at DESC");

    let rows = sqlx::query_as::<_, ProductRow>(&sql)
        .bind(all_rows)
        .bind(query.category.as_deref())
        .bind(query.search.as_deref())
        .bind(query.featured)
        .fetch_all(pool)
        .await?;

    Ok(Json(rows.into_iter().map(ProductDto::from).collect()))
}

async fn get_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id_or_slug): Path<String>,
    Query(query): Query<ProductQuery>,
) -> Result<Json<ProductDto>, AppError> {
    let pool = state.db()?;
    let user = optional_user(&state, &headers).await?;
    let tier = requested_tier(
        &state,
        user.as_ref(),
        query.phone.as_deref(),
        query.tier.as_deref(),
    )
    .await?;

    let mut sql = format!(
        "SELECT {COLUMNS_P} FROM products p
         LEFT JOIN categories c ON c.slug = p.category_slug
         WHERE (p.slug = $1 OR p.id::text = $1)"
    );
    if let Some(tier) = tier.as_deref() {
        sql.push_str(&format!(
            " AND ({}) AND (c.slug IS NULL OR (c.active AND {}))",
            product_tier_column(tier),
            category_tier_column(tier)
        ));
    }
    sql.push_str(" LIMIT 1");

    let row = sqlx::query_as::<_, ProductRow>(&sql)
        .bind(&id_or_slug)
        .fetch_optional(pool)
        .await?
        .ok_or_else(|| AppError::not_found("Product not found"))?;
    Ok(Json(ProductDto::from(row)))
}

async fn list_categories(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<CategoryQuery>,
) -> Result<Json<Vec<CategoryDto>>, AppError> {
    let pool = state.db()?;
    let user = optional_user(&state, &headers).await?;
    // Admin screens show every category, including the hidden ones.
    let show_all = query.include_hidden.unwrap_or(false)
        || user.as_ref().is_some_and(|row| row.role == "admin");
    let tier = if show_all {
        None
    } else {
        requested_tier(
            &state,
            user.as_ref(),
            query.phone.as_deref(),
            query.tier.as_deref(),
        )
        .await?
    };

    let rows = match tier {
        None => {
            // Admin screens show every category, including the hidden ones.
            sqlx::query_as::<_, CategoryRow>(&format!(
                "SELECT {CATEGORY_COLUMNS} FROM categories ORDER BY sort_order ASC"
            ))
            .fetch_all(pool)
            .await?
        }
        Some(tier) => {
            sqlx::query_as::<_, CategoryRow>(&format!(
                "SELECT {CATEGORY_COLUMNS} FROM categories WHERE active AND {} ORDER BY sort_order ASC",
                category_own_column(&tier)
            ))
            .fetch_all(pool)
            .await?
        }
    };

    Ok(Json(rows.into_iter().map(CategoryDto::from).collect()))
}

async fn list_all_categories(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<CategoryDto>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = sqlx::query_as::<_, CategoryRow>(&format!(
        "SELECT {CATEGORY_COLUMNS} FROM categories ORDER BY sort_order ASC"
    ))
    .fetch_all(pool)
    .await?;
    Ok(Json(rows.into_iter().map(CategoryDto::from).collect()))
}

/// Deletes a category. Its products stay in the store but lose their category.
async fn delete_category(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(slug): Path<String>,
) -> Result<Json<CategoryDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let row = sqlx::query_as::<_, CategoryRow>(&format!(
        "SELECT {CATEGORY_COLUMNS} FROM categories WHERE slug = $1"
    ))
    .bind(&slug)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::not_found("Category not found"))?;

    sqlx::query("UPDATE products SET category_slug = '' WHERE category_slug = $1")
        .bind(&slug)
        .execute(pool)
        .await?;
    sqlx::query("DELETE FROM categories WHERE slug = $1")
        .bind(&slug)
        .execute(pool)
        .await?;

    Ok(Json(CategoryDto::from(row)))
}

async fn save_category(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(slug): Path<String>,
    Json(body): Json<SaveCategoryRequest>,
) -> Result<Json<CategoryDto>, AppError> {
    current_admin(&state, &headers).await?;
    if slug.trim().is_empty() {
        return Err(AppError::validation_error("Category slug is required"));
    }
    if body.name_ar.trim().is_empty() || body.name_en.trim().is_empty() {
        return Err(AppError::validation_error("Category name is required"));
    }
    let pool = state.db()?;
    let row = sqlx::query_as::<_, CategoryRow>(&format!(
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
    .bind(&slug)
    .bind(&body.name_ar)
    .bind(&body.name_en)
    .bind(body.order.unwrap_or(0))
    .bind(body.active.unwrap_or(true))
    .bind(body.image.clone().unwrap_or_default())
    .bind(body.visible_to_retail.unwrap_or(true))
    .bind(body.visible_to_half.unwrap_or(true))
    .bind(body.visible_to_wholesale.unwrap_or(true))
    .fetch_one(pool)
    .await?;
    Ok(Json(CategoryDto::from(row)))
}

fn check_product(body: &SaveProductRequest) -> Result<(), AppError> {
    if body.name_ar.trim().is_empty() || body.name_en.trim().is_empty() {
        return Err(AppError::validation_error("Product name is required"));
    }
    if body.category.trim().is_empty() {
        return Err(AppError::validation_error("Category is required"));
    }
    if body.price_usd <= 0.0 {
        return Err(AppError::validation_error("Price must be greater than zero"));
    }
    if let Some(value) = body.wholesale_price_usd {
        if value < 0.0 {
            return Err(AppError::validation_error("Wholesale price must not be negative"));
        }
    }
    if let Some(value) = body.half_wholesale_price_usd {
        if value < 0.0 {
            return Err(AppError::validation_error("Half-wholesale price must not be negative"));
        }
    }
    if let (Some(whole), Some(half)) = (body.wholesale_price_usd, body.half_wholesale_price_usd) {
        if whole > half {
            return Err(AppError::validation_error(
                "Wholesale price must not be higher than the half-wholesale price",
            ));
        }
    }
    let half_from = body.half_wholesale_min_qty.unwrap_or(1);
    let wholesale_from = body.wholesale_min_qty.unwrap_or(10);
    if half_from < 1 {
        return Err(AppError::validation_error(
            "The half-wholesale quantity must be at least 1",
        ));
    }
    if wholesale_from < 1 {
        return Err(AppError::validation_error("The wholesale quantity must be at least 1"));
    }
    if wholesale_from <= half_from {
        return Err(AppError::validation_error(
            "The wholesale quantity must be higher than the half-wholesale quantity",
        ));
    }
    if let Some(discount) = &body.discount {
        if discount.kind != "percent" && discount.kind != "amount" {
            return Err(AppError::validation_error("Discount type must be percent or amount"));
        }
        if discount.value < 0.0 {
            return Err(AppError::validation_error("Discount must not be negative"));
        }
    }
    for image in &body.images {
        if !image.starts_with("/media/") && !image.starts_with("http") {
            return Err(AppError::validation_error("Image URLs must come from the media library"));
        }
    }
    Ok(())
}

async fn create_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<SaveProductRequest>,
) -> Result<Json<ProductDto>, AppError> {
    current_admin(&state, &headers).await?;
    check_product(&body)?;

    let pool = state.db()?;
    let slug = format!(
        "{}-{}",
        body.name_en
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
    .bind(&body.name_ar)
    .bind(&body.name_en)
    .bind(&body.description_ar)
    .bind(&body.description_en)
    .bind(&body.details_ar)
    .bind(&body.details_en)
    .bind(&body.category)
    .bind(body.price_usd)
    .bind(body.discount.as_ref().map(|d| d.kind.clone()))
    .bind(body.discount.as_ref().map(|d| d.value))
    .bind(body.availability.clone().unwrap_or_else(|| "available".to_string()))
    .bind(body.status.clone().unwrap_or_else(|| "draft".to_string()))
    .bind(body.featured.unwrap_or(false))
    .bind(body.is_new.unwrap_or(true))
    .bind(if body.hues.is_empty() { vec![142, 86] } else { body.hues.clone() })
    .bind(body.images.first().cloned().unwrap_or_default())
    .bind(&body.images)
    .bind(&body.video_url)
    .bind(body.stock)
    .bind(body.wholesale_price_usd)
    .bind(body.half_wholesale_price_usd)
    .bind(body.half_wholesale_min_qty.unwrap_or(1))
    .bind(body.wholesale_min_qty.unwrap_or(10))
    .bind(body.visible_to_retail.unwrap_or(true))
    .bind(body.visible_to_half.unwrap_or(true))
    .bind(body.visible_to_wholesale.unwrap_or(true))
    .bind(&body.sku)
    .bind(&body.barcode)
    .execute(pool)
    .await?;

    let sql = format!("SELECT {COLUMNS} FROM products WHERE id = $1");
    let row = sqlx::query_as::<_, ProductRow>(&sql)
        .bind(id)
        .fetch_one(pool)
        .await?;
    Ok(Json(ProductDto::from(row)))
}

async fn delete_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<ProductDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("Product not found"))?;

    let sql = format!("SELECT {COLUMNS} FROM products WHERE id = $1");
    let row = sqlx::query_as::<_, ProductRow>(&sql)
        .bind(id)
        .fetch_optional(pool)
        .await?
        .ok_or_else(|| AppError::not_found("Product not found"))?;

    sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?;

    Ok(Json(ProductDto::from(row)))
}

async fn update_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<SaveProductRequest>,
) -> Result<Json<ProductDto>, AppError> {
    current_admin(&state, &headers).await?;
    check_product(&body)?;
    let pool = state.db()?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("Product not found"))?;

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
    .bind(&body.name_ar)
    .bind(&body.name_en)
    .bind(&body.description_ar)
    .bind(&body.description_en)
    .bind(&body.details_ar)
    .bind(&body.details_en)
    .bind(&body.category)
    .bind(body.price_usd)
    .bind(body.discount.as_ref().map(|d| d.kind.clone()))
    .bind(body.discount.as_ref().map(|d| d.value))
    .bind(&body.availability)
    .bind(&body.status)
    .bind(body.featured)
    .bind(body.is_new)
    .bind(if body.hues.is_empty() { vec![142, 86] } else { body.hues.clone() })
    .bind(body.images.first().cloned().unwrap_or_default())
    .bind(&body.images)
    .bind(&body.video_url)
    .bind(body.stock)
    .bind(body.wholesale_price_usd)
    .bind(body.half_wholesale_price_usd)
    .bind(body.half_wholesale_min_qty.unwrap_or(1))
    .bind(body.wholesale_min_qty.unwrap_or(10))
    .bind(body.visible_to_retail.unwrap_or(true))
    .bind(body.visible_to_half.unwrap_or(true))
    .bind(body.visible_to_wholesale.unwrap_or(true))
    .bind(&body.sku)
    .bind(&body.barcode)
    .execute(pool)
    .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::not_found("Product not found"));
    }

    let sql = format!("SELECT {COLUMNS} FROM products WHERE id = $1");
    let row = sqlx::query_as::<_, ProductRow>(&sql)
        .bind(id)
        .fetch_one(pool)
        .await?;
    Ok(Json(ProductDto::from(row)))
}
