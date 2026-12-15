use sqlx::postgres::{PgPool, PgPoolOptions};
use std::time::Duration;

/// Database connection pool
pub type DbPool = PgPool;

/// Connect to PostgreSQL with a short timeout so the API can boot without a database.
pub async fn connect(database_url: &str) -> Result<DbPool, sqlx::Error> {
    PgPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(3))
        .connect(database_url)
        .await
}

/// Migration files are applied in order. Each statement is sent on its own.
const MIGRATIONS: &[&str] = &[
    include_str!("../migrations/0001_init.sql"),
    include_str!("../migrations/0002_media.sql"),
    include_str!("../migrations/0003_branding.sql"),
    include_str!("../migrations/0004_branding_one_image.sql"),
    include_str!("../migrations/0005_wholesale.sql"),
    include_str!("../migrations/0006_wholesale_ranges.sql"),
    include_str!("../migrations/0007_notifications_activity.sql"),
    include_str!("../migrations/0008_tier_visibility.sql"),
    include_str!("../migrations/0009_customer_tiers.sql"),
    include_str!("../migrations/0010_product_sku_barcode.sql"),
    include_str!("../migrations/0011_store_whatsapp.sql"),
    include_str!("../migrations/0012_marketers.sql"),
    include_str!("../migrations/0013_order_statuses.sql"),
    include_str!("../migrations/0014_merchant_applications.sql"),
    include_str!("../migrations/0015_approved_merchants_as_customers.sql"),
];

pub async fn migrate(pool: &DbPool) -> Result<(), sqlx::Error> {
    for schema in MIGRATIONS {
        for statement in schema.split(';') {
            let statement = statement.trim();
            if statement.is_empty() {
                continue;
            }
            sqlx::query(statement).execute(pool).await?;
        }
    }
    Ok(())
}
