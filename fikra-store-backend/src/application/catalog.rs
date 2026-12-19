//! Catalog use cases: products, categories, and customer-type filtering.

use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::catalog::{
    CategoryInput, CategoryRow, ProductInput, ProductRow,
};
use crate::infrastructure::db::identity::UserRow;
use crate::state::AppState;
use uuid::Uuid;

pub async fn list_products(
    pool: &db::DbPool,
    all_rows: bool,
    category: Option<&str>,
    search: Option<&str>,
    featured: Option<bool>,
    tier: Option<&str>,
) -> Result<Vec<ProductRow>, AppError> {
    Ok(db::catalog::list_products(pool, all_rows, category, search, featured, tier).await?)
}

pub async fn get_product(
    pool: &db::DbPool,
    id_or_slug: &str,
    tier: Option<&str>,
    all_rows: bool,
) -> Result<Option<ProductRow>, AppError> {
    Ok(db::catalog::get_product(pool, id_or_slug, tier, all_rows).await?)
}

pub async fn list_categories(
    pool: &db::DbPool,
    tier: Option<&str>,
) -> Result<Vec<CategoryRow>, AppError> {
    Ok(db::catalog::list_categories(pool, tier).await?)
}

pub async fn create_product(
    pool: &db::DbPool,
    input: ProductInput<'_>,
) -> Result<ProductRow, AppError> {
    Ok(db::catalog::create_product(pool, &input).await?)
}

pub async fn update_product(
    pool: &db::DbPool,
    id: Uuid,
    input: ProductInput<'_>,
) -> Result<Option<ProductRow>, AppError> {
    Ok(db::catalog::update_product(pool, id, &input).await?)
}

pub async fn delete_product(
    pool: &db::DbPool,
    id: Uuid,
) -> Result<Option<ProductRow>, AppError> {
    Ok(db::catalog::delete_product(pool, id).await?)
}

pub async fn upsert_category(
    pool: &db::DbPool,
    slug: &str,
    input: CategoryInput<'_>,
) -> Result<CategoryRow, AppError> {
    Ok(db::catalog::upsert_category(pool, slug, &input).await?)
}

pub async fn delete_category(
    pool: &db::DbPool,
    slug: &str,
) -> Result<Option<CategoryRow>, AppError> {
    Ok(db::catalog::delete_category(pool, slug).await?)
}

/// The customer type this request is filtered by. `None` means no filter (admin).
/// Guests always see the retail catalog. Query `tier` and `phone` are ignored.
pub async fn requested_tier(
    _state: &AppState,
    user: Option<&UserRow>,
    _phone: Option<&str>,
    _tier: Option<&str>,
) -> Result<Option<String>, AppError> {
    match user {
        Some(row) if row.role == "admin" => Ok(None),
        Some(row) if !row.price_tier.is_empty() => Ok(Some(row.price_tier.clone())),
        Some(_) => Ok(Some("retail".to_string())),
        None => Ok(Some("retail".to_string())),
    }
}

/// Wholesale prices are for the admin and for customers whose tier uses them.
pub fn reveal_wholesale_prices(user: Option<&UserRow>) -> bool {
    match user {
        Some(row) if row.role == "admin" => true,
        Some(row) => row.price_tier == "half" || row.price_tier == "wholesale",
        None => false,
    }
}
