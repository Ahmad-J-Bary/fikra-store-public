//! List categories for the storefront and save them for the admin.

use super::dto::{CategoryDto, CategoryQuery, ReorderCategoriesRequest, SaveCategoryRequest};
use crate::adapters::http::auth::{current_admin, optional_user};
use crate::application::catalog as catalog_use_cases;
use crate::errors::AppError;
use crate::infrastructure::db::catalog::CategoryInput;
use crate::state::AppState;
use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::HeaderMap;

pub(super) async fn list_categories(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<CategoryQuery>,
) -> Result<Json<Vec<CategoryDto>>, AppError> {
    let pool = state.db()?;
    let user = optional_user(&state, &headers).await?;
    // Admin screens show every category, including the hidden ones.
    let show_all = user.as_ref().is_some_and(|row| row.role == "admin");
    let _ = query.include_hidden;
    let tier = if show_all {
        None
    } else {
        catalog_use_cases::requested_tier(
            &state,
            user.as_ref(),
            query.phone.as_deref(),
            query.tier.as_deref(),
        )
        .await?
    };
    let rows = catalog_use_cases::list_categories(pool, tier.as_deref()).await?;
    Ok(Json(rows.into_iter().map(CategoryDto::from).collect()))
}

pub(super) async fn list_all_categories(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<CategoryDto>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = catalog_use_cases::list_categories(pool, None).await?;
    Ok(Json(rows.into_iter().map(CategoryDto::from).collect()))
}

/// Saves the order the admin set. The storefront reads the same order.
pub(super) async fn reorder_categories(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<ReorderCategoriesRequest>,
) -> Result<Json<Vec<CategoryDto>>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let rows = catalog_use_cases::reorder_categories(pool, body.slugs).await?;
    Ok(Json(rows.into_iter().map(CategoryDto::from).collect()))
}

/// Deletes a category. Its products stay in the store but lose their category.
pub(super) async fn delete_category(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(slug): Path<String>,
) -> Result<Json<CategoryDto>, AppError> {
    current_admin(&state, &headers).await?;
    let pool = state.db()?;
    let row = catalog_use_cases::delete_category(pool, &slug)
        .await?
        .ok_or_else(|| AppError::not_found("Category not found"))?;
    Ok(Json(CategoryDto::from(row)))
}

pub(super) async fn save_category(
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
    if !image.trim().is_empty() && !crate::domain::settings::valid_media_url(image.trim()) {
        return Err(AppError::validation_error(
            "Category image must come from the media library",
        ));
    }
    let row = catalog_use_cases::upsert_category(
        pool,
        &slug,
        CategoryInput {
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
