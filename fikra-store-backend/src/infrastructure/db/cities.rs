//! Delivery cities and their shipping fees.

use crate::infrastructure::db::DbPool;
use serde::Serialize;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeliveryCityRow {
    pub id: Uuid,
    pub name: String,
    pub shipping_usd: f64,
    pub active: bool,
    pub sort_order: i32,
}

pub async fn list(pool: &DbPool, active_only: bool) -> Result<Vec<DeliveryCityRow>, sqlx::Error> {
    sqlx::query_as::<_, DeliveryCityRow>(
        "SELECT id, name, shipping_usd, active, sort_order FROM delivery_cities
         WHERE ($1 = FALSE OR active = TRUE)
         ORDER BY sort_order, name",
    )
    .bind(active_only)
    .fetch_all(pool)
    .await
}

pub async fn find_shipping_by_name(
    pool: &DbPool,
    name: &str,
) -> Result<Option<f64>, sqlx::Error> {
    sqlx::query_scalar("SELECT shipping_usd FROM delivery_cities WHERE name = $1")
        .bind(name)
        .fetch_optional(pool)
        .await
}

pub async fn insert(
    pool: &DbPool,
    name: &str,
    shipping_usd: f64,
    active: bool,
) -> Result<DeliveryCityRow, sqlx::Error> {
    sqlx::query_as::<_, DeliveryCityRow>(
        "INSERT INTO delivery_cities (id, name, shipping_usd, active, sort_order)
         VALUES ($1, $2, $3, $4,
                 COALESCE((SELECT MAX(sort_order) + 1 FROM delivery_cities), 1))
         RETURNING id, name, shipping_usd, active, sort_order",
    )
    .bind(Uuid::new_v4())
    .bind(name)
    .bind(shipping_usd)
    .bind(active)
    .fetch_one(pool)
    .await
}

pub async fn update(
    pool: &DbPool,
    id: Uuid,
    name: &str,
    shipping_usd: f64,
    active: bool,
) -> Result<Option<DeliveryCityRow>, sqlx::Error> {
    sqlx::query_as::<_, DeliveryCityRow>(
        "UPDATE delivery_cities
         SET name = $2, shipping_usd = $3, active = $4
         WHERE id = $1
         RETURNING id, name, shipping_usd, active, sort_order",
    )
    .bind(id)
    .bind(name)
    .bind(shipping_usd)
    .bind(active)
    .fetch_optional(pool)
    .await
}

pub async fn delete(pool: &DbPool, id: Uuid) -> Result<bool, sqlx::Error> {
    let affected = sqlx::query("DELETE FROM delivery_cities WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?
        .rows_affected();
    Ok(affected > 0)
}
