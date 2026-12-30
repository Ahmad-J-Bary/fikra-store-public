//! Catalog use cases: products, categories, and customer-type filtering.

use crate::application::records::{CategoryInput, CategoryRow, ProductInput, ProductRow, UserRow};
use crate::errors::AppError;
use crate::state::AppState;
use uuid::Uuid;

#[allow(clippy::too_many_arguments)]
pub async fn list_products(
    state: &AppState,
    all_rows: bool,
    category: Option<&str>,
    search: Option<&str>,
    featured: Option<bool>,
    tier: Option<&str>,
    limit: i64,
    offset: i64,
) -> Result<Vec<ProductRow>, AppError> {
    state
        .store
        .list_products(all_rows, category, search, featured, tier, limit, offset)
        .await
}

pub async fn get_product(
    state: &AppState,
    id_or_slug: &str,
    tier: Option<&str>,
    all_rows: bool,
) -> Result<Option<ProductRow>, AppError> {
    state.store.get_product(id_or_slug, tier, all_rows).await
}

pub async fn list_categories(
    state: &AppState,
    tier: Option<&str>,
) -> Result<Vec<CategoryRow>, AppError> {
    state.store.list_categories(tier).await
}

pub async fn create_product(
    state: &AppState,
    input: ProductInput<'_>,
) -> Result<ProductRow, AppError> {
    state.store.create_product(&input).await
}

pub async fn update_product(
    state: &AppState,
    id: Uuid,
    input: ProductInput<'_>,
) -> Result<Option<ProductRow>, AppError> {
    state.store.update_product(id, &input).await
}

pub async fn delete_product(state: &AppState, id: Uuid) -> Result<Option<ProductRow>, AppError> {
    state.store.delete_product(id).await
}

pub async fn upsert_category(
    state: &AppState,
    slug: &str,
    input: CategoryInput<'_>,
) -> Result<CategoryRow, AppError> {
    state.store.upsert_category(slug, &input).await
}

pub async fn delete_category(
    state: &AppState,
    slug: &str,
) -> Result<Option<CategoryRow>, AppError> {
    state.store.delete_category(slug).await
}

/// Saves the admin's category order and returns the list in that order.
pub async fn reorder_categories(
    state: &AppState,
    slugs: Vec<String>,
) -> Result<Vec<CategoryRow>, AppError> {
    let current = state.store.list_categories(None).await?;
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
    state.store.reorder_categories(&ordered).await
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
