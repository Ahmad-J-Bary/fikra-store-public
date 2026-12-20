//! Product and category SQL.

mod categories;
mod products;
mod rows;

pub use categories::{
    CategoryInput, delete_category, list_categories, reorder_categories, upsert_category,
};
pub use products::{
    ProductInput, create_product, delete_product, get_product, list_products, update_product,
};
pub use rows::{CategoryRow, ProductRow};
