//! Products and categories. The SQL lives in infrastructure::db::catalog.

use crate::adapters::http::auth::{current_admin, optional_user};
use crate::domain::catalog::Localized;
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::catalog::{CategoryInput, CategoryRow, ProductInput, ProductRow};
use crate::infrastructure::db::identity::UserRow;
use crate::state::AppState;
use axum::extract::{Path, Query, State};
use axum::http::HeaderMap;
use axum::routing::{get, put};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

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
    user: Option<&UserRow>,
    phone: Option<&str>,
    tier: Option<&str>,
) -> Result<Option<String>, AppError> {
    match user {
        Some(row) if row.role == "admin" => Ok(None),
        Some(row) => Ok(Some(row.price_tier.clone())),
        None => match phone.map(str::trim).filter(|value| !value.is_empty()) {
            // The server decides, so a visitor cannot pick a cheaper type for themselves.
            Some(phone) => {
                let pool = state.db()?;
                Ok(Some(db::customers::tier_for_phone(pool, phone).await?))
            }
            None => Ok(Some(known_tier(tier))),
        },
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
    #[serde(default, deserialize_with = "empty_string_as_none")]
    pub sku: Option<String>,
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
        .route("/", get(list_products).post(create_product))
        .route("/categories", get(list_categories))
        .route("/:id", get(get_product).put(update_product).delete(delete_product))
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
    let tier = requested_tier(&state, user.as_ref(), query.phone.as_deref(), query.tier.as_deref()).await?;
    // The admin panel needs the draft rows; the storefront sees active rows only.
    let all_rows = query.include_drafts.unwrap_or(false) || user.as_ref().is_some_and(|u| u.role == "admin");
    let rows = db::catalog::list_products(
        pool,
        all_rows,
        query.category.as_deref(),
        query.search.as_deref(),
        query.featured,
        tier.as_deref(),
    )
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
    let tier = requested_tier(&state, user.as_ref(), query.phone.as_deref(), query.tier.as_deref()).await?;
    let row = db::catalog::get_product(pool, &id_or_slug, tier.as_deref())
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
        requested_tier(&state, user.as_ref(), query.phone.as_deref(), query.tier.as_deref()).await?
    };
    let rows = db::catalog::list_categories(pool, tier.as_deref()).await?;
    Ok(Json(rows.into_iter().map(CategoryDto::from).collect()))
}

async fn list_all_categories(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<CategoryDto>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = db::catalog::list_categories(pool, None).await?;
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
    let row = db::catalog::delete_category(pool, &slug)
        .await?
        .ok_or_else(|| AppError::not_found("Category not found"))?;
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
    let image = body.image.unwrap_or_default();
    let row = db::catalog::upsert_category(
        pool,
        &slug,
        &CategoryInput {
            name_ar: &body.name_ar,
            name_en: &body.name_en,
            order: body.order.unwrap_or(0),
            active: body.active.unwrap_or(true),
            image: &image,
            visible_to_retail: body.visible_to_retail.unwrap_or(true),
            visible_to_half: body.visible_to_half.unwrap_or(true),
            visible_to_wholesale: body.visible_to_wholesale.unwrap_or(true),
        },
    )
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
    if let Some(value) = body.wholesale_price_usd
        && value < 0.0
    {
        return Err(AppError::validation_error("Wholesale price must not be negative"));
    }
    if let Some(value) = body.half_wholesale_price_usd
        && value < 0.0
    {
        return Err(AppError::validation_error("Half-wholesale price must not be negative"));
    }
    if let (Some(whole), Some(half)) = (body.wholesale_price_usd, body.half_wholesale_price_usd)
        && whole > half
    {
        return Err(AppError::validation_error(
            "Wholesale price must not be higher than the half-wholesale price",
        ));
    }
    let half_from = body.half_wholesale_min_qty.unwrap_or(1);
    let wholesale_from = body.wholesale_min_qty.unwrap_or(10);
    if half_from < 1 {
        return Err(AppError::validation_error("The half-wholesale quantity must be at least 1"));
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
        if !crate::domain::settings::valid_media_url(image) {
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
    let row = db::catalog::create_product(pool, &product_input(&body)).await?;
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
    let row = db::catalog::update_product(pool, id, &product_input(&body))
        .await?
        .ok_or_else(|| AppError::not_found("Product not found"))?;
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
    let row = db::catalog::delete_product(pool, id)
        .await?
        .ok_or_else(|| AppError::not_found("Product not found"))?;
    Ok(Json(ProductDto::from(row)))
}

fn product_input(body: &SaveProductRequest) -> ProductInput<'_> {
    ProductInput {
        name_ar: &body.name_ar,
        name_en: &body.name_en,
        description_ar: &body.description_ar,
        description_en: &body.description_en,
        details_ar: &body.details_ar,
        details_en: &body.details_en,
        category: &body.category,
        price_usd: body.price_usd,
        discount: body.discount.as_ref().map(|d| (d.kind.as_str(), d.value)),
        availability: body.availability.as_deref(),
        status: body.status.as_deref(),
        featured: body.featured,
        is_new: body.is_new,
        hues: &body.hues,
        images: &body.images,
        video_url: body.video_url.as_deref(),
        stock: body.stock,
        wholesale_price_usd: body.wholesale_price_usd,
        half_wholesale_price_usd: body.half_wholesale_price_usd,
        half_wholesale_min_qty: body.half_wholesale_min_qty.unwrap_or(1),
        wholesale_min_qty: body.wholesale_min_qty.unwrap_or(10),
        visible_to_retail: body.visible_to_retail.unwrap_or(true),
        visible_to_half: body.visible_to_half.unwrap_or(true),
        visible_to_wholesale: body.visible_to_wholesale.unwrap_or(true),
        sku: body.sku.as_deref(),
        barcode: body.barcode.as_deref(),
    }
}
