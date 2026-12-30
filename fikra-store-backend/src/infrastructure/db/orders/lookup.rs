//! Lookups used while an order is being priced.

use super::rows::{MarketerCode, ProductPick};
use sqlx::{Postgres, Transaction};
use uuid::Uuid;

/// Atomic sequence value for the next order number.
pub async fn next_order_sequence(tx: &mut Transaction<'_, Postgres>) -> Result<i64, sqlx::Error> {
    sqlx::query_scalar("SELECT nextval('order_number_seq')")
        .fetch_one(&mut **tx)
        .await
}

pub async fn find_customer_by_phone(
    tx: &mut Transaction<'_, Postgres>,
    digits: &str,
) -> Result<Option<Uuid>, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT id FROM users
         WHERE role = 'customer'
           AND regexp_replace(phone, '[^0-9]', '', 'g') = $1
         ORDER BY created_at LIMIT 1",
    )
    .bind(digits)
    .fetch_optional(&mut **tx)
    .await
}

pub async fn find_product(
    tx: &mut Transaction<'_, Postgres>,
    key: &str,
) -> Result<Option<ProductPick>, sqlx::Error> {
    type Pick = (
        Uuid,
        String,
        String,
        f64,
        Option<String>,
        Option<f64>,
        String,
        Option<f64>,
        Option<f64>,
        bool,
        bool,
        bool,
        String,
        i32,
        String,
    );
    let product: Option<Pick> = sqlx::query_as(
        "SELECT id, name_ar, name_en, price_usd, discount_type, discount_value, availability,
                wholesale_price_usd, half_wholesale_price_usd,
                visible_to_retail, visible_to_half, visible_to_wholesale,
                category_slug, stock, colors
         FROM products WHERE (id::text = $1 OR slug = $1) AND status = 'active'",
    )
    .bind(key)
    .fetch_optional(&mut **tx)
    .await?;
    Ok(product.map(
        |(
            id,
            name_ar,
            name_en,
            price_usd,
            discount_type,
            discount_value,
            availability,
            wholesale_price_usd,
            half_wholesale_price_usd,
            visible_to_retail,
            visible_to_half,
            visible_to_wholesale,
            category_slug,
            stock,
            colors,
        )| ProductPick {
            id,
            name_ar,
            name_en,
            price_usd,
            discount_type,
            discount_value,
            availability,
            wholesale_price_usd,
            half_wholesale_price_usd,
            visible_to_retail,
            visible_to_half,
            visible_to_wholesale,
            category_slug,
            stock,
            colors,
        },
    ))
}

pub async fn find_category_visibility(
    tx: &mut Transaction<'_, Postgres>,
    slug: &str,
) -> Result<Option<(bool, bool, bool, bool)>, sqlx::Error> {
    sqlx::query_as(
        "SELECT active, visible_to_retail, visible_to_half, visible_to_wholesale
         FROM categories WHERE slug = $1",
    )
    .bind(slug)
    .fetch_optional(&mut **tx)
    .await
}

type MarketerCodeRow = (
    Uuid,
    String,
    f64,
    f64,
    String,
    bool,
    Option<chrono::DateTime<chrono::Utc>>,
    Option<chrono::DateTime<chrono::Utc>>,
);

pub async fn find_marketer_by_code(
    tx: &mut Transaction<'_, Postgres>,
    code: &str,
) -> Result<Option<MarketerCode>, sqlx::Error> {
    let found: Option<MarketerCodeRow> = sqlx::query_as(
        "SELECT m.user_id, u.phone, m.customer_discount_pct, m.commission_pct,
                m.status, m.code_active, m.code_starts_at, m.code_ends_at
         FROM marketers m JOIN users u ON u.id = m.user_id
         WHERE upper(m.code) = $1 AND u.is_active = TRUE",
    )
    .bind(code)
    .fetch_optional(&mut **tx)
    .await?;
    Ok(found.map(
        |(
            user_id,
            phone,
            customer_discount_pct,
            commission_pct,
            status,
            code_active,
            code_starts_at,
            code_ends_at,
        )| MarketerCode {
            user_id,
            phone,
            customer_discount_pct,
            commission_pct,
            status,
            code_active,
            code_starts_at,
            code_ends_at,
        },
    ))
}
