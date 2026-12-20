//! Category queries: list, save, and delete.

use super::rows::{CATEGORY_COLUMNS, CategoryRow, category_own_column};
use crate::infrastructure::db::DbPool;

pub async fn list_categories(
    pool: &DbPool,
    tier: Option<&str>,
) -> Result<Vec<CategoryRow>, sqlx::Error> {
    match tier {
        None => {
            sqlx::query_as::<_, CategoryRow>(&format!(
                "SELECT {CATEGORY_COLUMNS} FROM categories ORDER BY sort_order ASC, name_ar ASC"
            ))
            .fetch_all(pool)
            .await
        }
        Some(tier) => sqlx::query_as::<_, CategoryRow>(&format!(
            "SELECT {CATEGORY_COLUMNS} FROM categories WHERE active AND {} ORDER BY sort_order ASC, name_ar ASC",
            category_own_column(tier)
        ))
        .fetch_all(pool)
        .await,
    }
}

pub async fn delete_category(
    pool: &DbPool,
    slug: &str,
) -> Result<Option<CategoryRow>, sqlx::Error> {
    let mut tx = pool.begin().await?;
    let row = sqlx::query_as::<_, CategoryRow>(&format!(
        "SELECT {CATEGORY_COLUMNS} FROM categories WHERE slug = $1"
    ))
    .bind(slug)
    .fetch_optional(&mut *tx)
    .await?;
    let Some(row) = row else {
        return Ok(None);
    };
    // Its products stay in the store but lose their category.
    sqlx::query("UPDATE products SET category_slug = '' WHERE category_slug = $1")
        .bind(slug)
        .execute(&mut *tx)
        .await?;
    sqlx::query("DELETE FROM categories WHERE slug = $1")
        .bind(slug)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(Some(row))
}

pub struct CategoryInput<'a> {
    pub name_ar: &'a str,
    pub name_en: &'a str,
    pub order: i32,
    pub active: bool,
    pub image: &'a str,
    pub visible_to_retail: bool,
    pub visible_to_half: bool,
    pub visible_to_wholesale: bool,
}

pub async fn upsert_category(
    pool: &DbPool,
    slug: &str,
    input: &CategoryInput<'_>,
) -> Result<CategoryRow, sqlx::Error> {
    sqlx::query_as::<_, CategoryRow>(&format!(
        "INSERT INTO categories (slug, name_ar, name_en, sort_order, active, image_url,
             visible_to_retail, visible_to_half, visible_to_wholesale)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (slug) DO UPDATE SET
             name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en,
             sort_order = EXCLUDED.sort_order, active = EXCLUDED.active,
             image_url = EXCLUDED.image_url,
             visible_to_retail = EXCLUDED.visible_to_retail,
             visible_to_half = EXCLUDED.visible_to_half,
             visible_to_wholesale = EXCLUDED.visible_to_wholesale
         RETURNING {CATEGORY_COLUMNS}"
    ))
    .bind(slug)
    .bind(input.name_ar)
    .bind(input.name_en)
    .bind(input.order)
    .bind(input.active)
    .bind(input.image)
    .bind(input.visible_to_retail)
    .bind(input.visible_to_half)
    .bind(input.visible_to_wholesale)
    .fetch_one(pool)
    .await
}

/// Writes the display order. `slugs` is the full list, first category first.
pub async fn reorder_categories(
    pool: &DbPool,
    slugs: &[String],
) -> Result<Vec<CategoryRow>, sqlx::Error> {
    let mut tx = pool.begin().await?;
    for (index, slug) in slugs.iter().enumerate() {
        sqlx::query("UPDATE categories SET sort_order = $2 WHERE slug = $1")
            .bind(slug)
            .bind(index as i32)
            .execute(&mut *tx)
            .await?;
    }
    tx.commit().await?;
    list_categories(pool, None).await
}
