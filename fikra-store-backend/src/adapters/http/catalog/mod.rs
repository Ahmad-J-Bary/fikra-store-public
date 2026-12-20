//! Products and categories. The SQL lives in infrastructure::db::catalog.

mod categories;
mod dto;
mod products;

use crate::state::AppState;
use axum::Router;
use axum::routing::{get, put};

pub use dto::{
    CategoryDto, CategoryQuery, DiscountDto, ProductColorDto, ProductDto, ProductQuery,
    SaveCategoryRequest, SaveProductRequest,
};

pub fn router() -> Router<AppState> {
    Router::new()
        .route(
            "/",
            get(products::list_products).post(products::create_product),
        )
        .route("/categories", get(categories::list_categories))
        .route(
            "/:id",
            get(products::get_product)
                .put(products::update_product)
                .delete(products::delete_product),
        )
}

/// Admin category screens: every category, with its visibility switches.
pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(categories::list_all_categories))
        .route("/reorder", put(categories::reorder_categories))
        .route(
            "/:slug",
            put(categories::save_category).delete(categories::delete_category),
        )
}
