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
) -> Result<Option<ProductRow>, AppError> {
    Ok(db::catalog::get_product(pool, id_or_slug, tier).await?)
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
pub async fn requested_tier(
    state: &AppState,
    user: Option<&UserRow>,
    phone: Option<&str>,
    tier: Option<&str>,
) -> Result<Option<String>, AppError> {
    match user {
        Some(row) if row.role == "admin" => Ok(None),
        Some(row) => Ok(Some(row.price_tier.clone())),
        None => match phone.map(str::trim).filter(|value| !value.is_empty()) {
            Some(phone) => {
                let pool = state.db()?;
                Ok(Some(db::customers::tier_for_phone(pool, phone).await?))
            }
            None => Ok(Some(match tier.unwrap_or("retail") {
                "half" => "half".to_string(),
                "wholesale" => "wholesale".to_string(),
                _ => "retail".to_string(),
            })),
        },
    }
}
