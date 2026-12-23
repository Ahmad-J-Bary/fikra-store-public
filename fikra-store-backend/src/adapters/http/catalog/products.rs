//! Read products for the storefront and write them for the admin.

use super::dto::{ProductDto, ProductQuery, SaveProductRequest, valid_hex_color};
use crate::adapters::http::auth::{current_admin, optional_user};
use crate::application::catalog as catalog_use_cases;
use crate::application::records::ProductInput;
use crate::errors::AppError;
use crate::state::AppState;
use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::HeaderMap;
use uuid::Uuid;

pub(super) async fn list_products(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<ProductQuery>,
) -> Result<Json<Vec<ProductDto>>, AppError> {
    let user = optional_user(&state, &headers).await?;
    let tier = catalog_use_cases::requested_tier(
        &state,
        user.as_ref(),
        query.phone.as_deref(),
        query.tier.as_deref(),
    )
    .await?;
    // Only an admin session may see drafts. A guest query flag is ignored.
    let all_rows = user.as_ref().is_some_and(|u| u.role == "admin");
    let audience = catalog_use_cases::price_audience(user.as_ref());
    let (limit, offset) = crate::adapters::http::normalize_page(query.limit, query.offset);
    let rows = catalog_use_cases::list_products(
        &state,
        all_rows,
        query.category.as_deref(),
        query.search.as_deref(),
        query.featured,
        tier.as_deref(),
        limit,
        offset,
    )
    .await?;
    Ok(Json(
        rows.into_iter()
            .map(|row| ProductDto::for_audience(row, audience))
            .collect(),
    ))
}

pub(super) async fn get_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id_or_slug): Path<String>,
    Query(query): Query<ProductQuery>,
) -> Result<Json<ProductDto>, AppError> {
    let user = optional_user(&state, &headers).await?;
    let tier = catalog_use_cases::requested_tier(
        &state,
        user.as_ref(),
        query.phone.as_deref(),
        query.tier.as_deref(),
    )
    .await?;
    let all_rows = user.as_ref().is_some_and(|u| u.role == "admin");
    let audience = catalog_use_cases::price_audience(user.as_ref());
    let row = catalog_use_cases::get_product(&state, &id_or_slug, tier.as_deref(), all_rows)
        .await?
        .ok_or_else(|| AppError::not_found("Product not found"))?;
    Ok(Json(ProductDto::for_audience(row, audience)))
}

fn check_product(body: &SaveProductRequest) -> Result<(), AppError> {
    if body.name_ar.trim().is_empty() || body.name_en.trim().is_empty() {
        return Err(AppError::validation_field(
            "name",
            "Product name is required",
            "اسم المنتج مطلوب",
        ));
    }
    if body.category.trim().is_empty() {
        return Err(AppError::validation_field(
            "category",
            "Category is required",
            "التصنيف مطلوب",
        ));
    }
    if body.price_usd <= 0.0 {
        return Err(AppError::validation_field(
            "priceUsd",
            "Price must be greater than zero",
            "السعر يجب أن يكون أكبر من صفر",
        ));
    }
    if let Some(value) = body.wholesale_price_usd
        && value < 0.0
    {
        return Err(AppError::validation_error(
            "Wholesale price must not be negative",
        ));
    }
    if let Some(value) = body.half_wholesale_price_usd
        && value < 0.0
    {
        return Err(AppError::validation_error(
            "Half-wholesale price must not be negative",
        ));
    }
    if let (Some(whole), Some(half)) = (
        positive_price(body.wholesale_price_usd),
        positive_price(body.half_wholesale_price_usd),
    ) && whole > half
    {
        return Err(AppError::validation_error(
            "Wholesale price must not be higher than the half-wholesale price",
        ));
    }
    if let Some(discount) = &body.discount {
        if discount.kind != "percent" && discount.kind != "amount" {
            return Err(AppError::validation_error(
                "Discount type must be percent or amount",
            ));
        }
        if discount.value < 0.0 {
            return Err(AppError::validation_error("Discount must not be negative"));
        }
    }
    for image in &body.images {
        if !crate::domain::settings::valid_media_url(image) {
            return Err(AppError::validation_error(
                "Image URLs must come from the media library",
            ));
        }
    }
    for color in &body.colors {
        if color.name.trim().is_empty() {
            return Err(AppError::validation_error("Color name is required"));
        }
        if let Some(hex) = &color.hex
            && !hex.trim().is_empty()
            && !valid_hex_color(hex.trim())
        {
            return Err(AppError::validation_error(
                "Color code must be a hex value like #FF0000",
            ));
        }
        if let Some(image) = &color.image
            && !image.trim().is_empty()
            && !crate::domain::settings::valid_media_url(image)
        {
            return Err(AppError::validation_error(
                "Color image URLs must come from the media library",
            ));
        }
    }
    if let Some(video) = body.video_url.as_deref()
        && !video.trim().is_empty()
        && !crate::domain::settings::valid_media_url(video)
    {
        return Err(AppError::validation_error(
            "Product video must come from the media library",
        ));
    }
    Ok(())
}

pub(super) async fn create_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<SaveProductRequest>,
) -> Result<Json<ProductDto>, AppError> {
    current_admin(&state, &headers).await?;
    check_product(&body)?;
    let row = catalog_use_cases::create_product(&state, product_input(&body)).await?;
    Ok(Json(ProductDto::from(row)))
}

pub(super) async fn update_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(body): Json<SaveProductRequest>,
) -> Result<Json<ProductDto>, AppError> {
    current_admin(&state, &headers).await?;
    check_product(&body)?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("Product not found"))?;
    let row = catalog_use_cases::update_product(&state, id, product_input(&body))
        .await?
        .ok_or_else(|| AppError::not_found("Product not found"))?;
    Ok(Json(ProductDto::from(row)))
}

pub(super) async fn delete_product(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<ProductDto>, AppError> {
    current_admin(&state, &headers).await?;
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("Product not found"))?;
    let row = catalog_use_cases::delete_product(&state, id)
        .await?
        .ok_or_else(|| AppError::not_found("Product not found"))?;
    Ok(Json(ProductDto::from(row)))
}

fn positive_price(value: Option<f64>) -> Option<f64> {
    value.filter(|price| *price > 0.0)
}

fn product_input(body: &SaveProductRequest) -> ProductInput<'_> {
    let colors = serde_json::to_string(&body.colors).unwrap_or_else(|_| "[]".to_string());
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
        colors,
        video_url: body.video_url.as_deref(),
        stock: body.stock,
        wholesale_price_usd: positive_price(body.wholesale_price_usd),
        half_wholesale_price_usd: positive_price(body.half_wholesale_price_usd),
        visible_to_retail: body.visible_to_retail.unwrap_or(true),
        // A merchant tier with no price is not offered, even if the switch was left on.
        visible_to_half: positive_price(body.half_wholesale_price_usd).is_some()
            && body.visible_to_half.unwrap_or(true),
        visible_to_wholesale: positive_price(body.wholesale_price_usd).is_some()
            && body.visible_to_wholesale.unwrap_or(true),
        sku: body.sku.as_deref(),
        barcode: body.barcode.as_deref(),
    }
}
