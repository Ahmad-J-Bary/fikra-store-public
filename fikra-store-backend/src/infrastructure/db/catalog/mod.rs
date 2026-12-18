//! Product and category SQL.

mod categories;
mod products;
mod rows;

pub use categories::{delete_category, list_categories, upsert_category, CategoryInput};
pub use products::{
    create_product, delete_product, get_product, list_products, update_product, ProductInput,
};
pub use rows::{CategoryRow, ProductRow};
