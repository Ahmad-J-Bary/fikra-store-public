mod common;

use common::{setup, unique};
use fikra_store_rust::infrastructure::seed::seed;

#[tokio::test]
async fn boot_seed_creates_admin_without_demo_catalog() {
    let app = setup().await;
    let email = format!("{}@example.test", unique("seed-admin"));
    seed(&app.pool, &email, "change-me-now")
        .await
        .expect("seed admin");

    let products: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM products WHERE slug IN ('airbeat-pro', 'sunset-lamp')",
    )
    .fetch_one(&app.pool)
    .await
    .unwrap();
    let categories: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM categories WHERE slug IN ('audio', 'watches', 'home', 'charging', 'gadgets', 'lighting')",
    )
    .fetch_one(&app.pool)
    .await
    .unwrap();
    let admin: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM users WHERE email = $1 AND role = 'admin'")
            .bind(&email)
            .fetch_one(&app.pool)
            .await
            .unwrap();

    assert_eq!(products, 0, "demo products must not be inserted");
    assert_eq!(categories, 0, "demo categories must not be inserted");
    assert_eq!(admin, 1, "admin account must still be created");
}
