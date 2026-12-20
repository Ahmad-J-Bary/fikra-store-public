//! Catalog use cases: products, categories, and customer-type filtering.

use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::catalog::{CategoryInput, CategoryRow, ProductInput, ProductRow};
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

pub async fn delete_product(pool: &db::DbPool, id: Uuid) -> Result<Option<ProductRow>, AppError> {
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

/// Saves the admin's category order and returns the list in that order.
pub async fn reorder_categories(
    pool: &db::DbPool,
    slugs: Vec<String>,
) -> Result<Vec<CategoryRow>, AppError> {
    let current = db::catalog::list_categories(pool, None).await?;
    // A browser may still hold a category the database no longer has.
    // Keep the requested order for real categories, then append any the client left out.
    let mut ordered = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for slug in &slugs {
        let slug = slug.trim();
        if slug.is_empty() || !seen.insert(slug.to_string()) {
            continue;
        }
        if current.iter().any(|row| row.slug == slug) {
            ordered.push(slug.to_string());
        }
    }
    for row in &current {
        if seen.insert(row.slug.clone()) {
            ordered.push(row.slug.clone());
        }
    }
    Ok(db::catalog::reorder_categories(pool, &ordered).await?)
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

/// Which merchant price, if any, this viewer may receive.
pub fn price_audience(user: Option<&UserRow>) -> PriceAudience {
    match user {
        Some(row) if row.role == "admin" => PriceAudience::Admin,
        Some(row) if row.price_tier == "half" => PriceAudience::Half,
        Some(row) if row.price_tier == "wholesale" => PriceAudience::Wholesale,
        _ => PriceAudience::Retail,
    }
}

/// The prices included in a catalog response.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PriceAudience {
    Admin,
    Retail,
    Half,
    Wholesale,
}
