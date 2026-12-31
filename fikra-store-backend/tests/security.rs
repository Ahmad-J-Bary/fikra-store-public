mod common;

use axum::http::{Method, StatusCode};
use common::{
    admin_cookie, cleanup_phone, customer_cookie, insert_product, send, setup, test_phone, unique,
};
use serde_json::json;
use uuid::Uuid;

#[tokio::test]
async fn guest_cannot_read_drafts_or_wholesale_prices() {
    let app = setup().await;
    let id = Uuid::new_v4();
    let slug = unique("draft-product-");
    sqlx::query(
        "INSERT INTO products (id, slug, name_ar, name_en, category_slug, price_usd, wholesale_price_usd, half_wholesale_price_usd, availability, status, visible_to_retail, visible_to_half, visible_to_wholesale, stock)
         VALUES ($1,$2,'مسودة','Draft product','',$3,10,12,'available','draft',TRUE,TRUE,TRUE,5)",
    )
    .bind(id)
    .bind(&slug)
    .bind(20.0)
    .execute(&app.pool)
    .await
    .unwrap();

    let (status, _, _) = send(
        &app,
        Method::GET,
        &format!("/api/v1/products/{slug}?include_drafts=true"),
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::NOT_FOUND);

    let product = insert_product(&app, "available", 25.0).await;
    sqlx::query(
        "UPDATE products SET wholesale_price_usd = 11, half_wholesale_price_usd = 15 WHERE id = $1",
    )
    .bind(product)
    .execute(&app.pool)
    .await
    .unwrap();

    let (status, body, _) = send(
        &app,
        Method::GET,
        "/api/v1/products?tier=wholesale&include_drafts=true",
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let rows = body.as_array().expect("product list");
    let row = rows
        .iter()
        .find(|item| item["id"] == product.to_string())
        .expect("active product is listed");
    assert!(row.get("wholesalePriceUsd").is_none());
    assert!(row.get("halfWholesalePriceUsd").is_none());
    assert!(rows.iter().all(|item| item["status"] == "active"));

    let _ = sqlx::query("DELETE FROM products WHERE id = $1 OR id = $2")
        .bind(id)
        .bind(product)
        .execute(&app.pool)
        .await;
}

#[tokio::test]
async fn merchant_application_and_tier_require_a_customer_session() {
    let app = setup().await;
    let phone = test_phone();

    let (status, _, _) = send(
        &app,
        Method::GET,
        &format!("/api/v1/customers/merchant-application?phone={phone}"),
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, _, _) = send(
        &app,
        Method::GET,
        &format!("/api/v1/customers/tier?phone={phone}"),
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/customers/merchant-application",
        Some(json!({
            "phone": phone,
            "store_name": "متجر",
            "business_type": "retail",
            "city": "دمشق",
            "expected_quantity": "10"
        })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, _, _) = send(
        &app,
        Method::PATCH,
        "/api/v1/customers/merchant-application",
        Some(json!({ "store_name": "متجر محدّث" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn merchant_can_update_store_name_on_approved_application() {
    let app = setup().await;
    let phone = test_phone();
    let cookie = customer_cookie(&app, &phone).await;
    let admin = admin_cookie(&app).await;
    let apply = json!({
        "phone": phone,
        "store_name": "متجر أول",
        "business_type": "retail",
        "city": "دمشق",
        "expected_quantity": "10"
    });
    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/customers/merchant-application",
        Some(apply),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/admin/customers/tiers",
        Some(json!({ "phone": phone, "tier": "half" })),
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::OK);

    let (status, body, _) = send(
        &app,
        Method::PATCH,
        "/api/v1/customers/merchant-application",
        Some(json!({ "store_name": "متجر بريميوم" })),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(body["application"]["storeName"], "متجر بريميوم");

    let (status, apps, _) = send(
        &app,
        Method::GET,
        "/api/v1/admin/customers/applications",
        None,
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{apps}");
    assert!(
        apps.as_array()
            .unwrap()
            .iter()
            .any(|row| { row["storeName"].as_str() == Some("متجر بريميوم") }),
        "{apps}"
    );

    cleanup_program_phone(&app, &phone).await;
}

async fn cleanup_program_phone(app: &common::TestApp, phone: &str) {
    let digits: String = phone.chars().filter(char::is_ascii_digit).collect();
    let _ = sqlx::query("DELETE FROM merchant_applications WHERE phone = $1 OR phone = $2")
        .bind(phone)
        .bind(&digits)
        .execute(&app.pool)
        .await;
    cleanup_phone(app, phone).await;
}

fn marketer_apply_body() -> serde_json::Value {
    json!({
        "channels": ["instagram"],
        "link": "instagram.com/test",
        "note": "",
        "methods": [{ "k": "cash", "details": { "number": "" } }],
        "fav": "cash",
        "agree": true
    })
}

#[tokio::test]
async fn merchant_cannot_apply_as_marketer() {
    let app = setup().await;
    let phone = test_phone();
    let cookie = customer_cookie(&app, &phone).await;
    let admin = admin_cookie(&app).await;

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/admin/customers/tiers",
        Some(json!({ "phone": phone, "tier": "half" })),
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/marketers/apply",
        Some(marketer_apply_body()),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::FORBIDDEN);

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/marketers/apply",
        Some(marketer_apply_body()),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    cleanup_program_phone(&app, &phone).await;
}

#[tokio::test]
async fn pending_merchant_application_blocks_marketer_apply() {
    let app = setup().await;
    let phone = test_phone();
    let cookie = customer_cookie(&app, &phone).await;

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/customers/merchant-application",
        Some(json!({
            "phone": phone,
            "store_name": "محل اختبار",
            "business_type": "",
            "city": "الدانا",
            "expected_quantity": ""
        })),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/marketers/apply",
        Some(marketer_apply_body()),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::FORBIDDEN);

    cleanup_program_phone(&app, &phone).await;
}

#[tokio::test]
async fn marketer_phone_cannot_apply_as_merchant() {
    let app = setup().await;
    let phone = test_phone();
    let cookie = customer_cookie(&app, &phone).await;
    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/marketers/apply",
        Some(marketer_apply_body()),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");

    let other_phone = phone.clone();
    let other_cookie = customer_cookie(&app, &other_phone).await;
    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/customers/merchant-application",
        Some(json!({
            "phone": other_phone,
            "store_name": "محل اختبار",
            "business_type": "",
            "city": "الدانا",
            "expected_quantity": ""
        })),
        Some(&other_cookie),
    )
    .await;
    assert_eq!(status, StatusCode::FORBIDDEN);

    let marketer_cookie = cookie;
    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/customers/merchant-application",
        Some(json!({
            "phone": phone,
            "store_name": "محل اختبار",
            "business_type": "",
            "city": "الدانا",
            "expected_quantity": ""
        })),
        Some(&marketer_cookie),
    )
    .await;
    assert_eq!(status, StatusCode::FORBIDDEN);

    cleanup_program_phone(&app, &phone).await;
}

#[tokio::test]
async fn whatsapp_pdf_requires_the_order_owner() {
    let app = setup().await;
    let phone = test_phone();
    let other = test_phone();
    let cookie = customer_cookie(&app, &phone).await;
    let other_cookie = customer_cookie(&app, &other).await;
    let product = insert_product(&app, "available", 18.0).await;

    let (status, order, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(json!({
            "items": [{ "product_id": product.to_string(), "qty": 1 }],
            "name": "عميل اختبار",
            "phone": phone,
            "city": "دمشق",
            "address": "شارع الاختبار"
        })),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let no = order["no"].as_str().unwrap().to_string();
    let pdf = json!({ "pdf_base64": "JVBERi0xLjQK", "file_name": "order.pdf" });

    let (status, _, _) = send(
        &app,
        Method::POST,
        &format!("/api/v1/orders/{no}/whatsapp"),
        Some(pdf.clone()),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, _, _) = send(
        &app,
        Method::POST,
        &format!("/api/v1/orders/{no}/whatsapp"),
        Some(pdf),
        Some(&other_cookie),
    )
    .await;
    assert_eq!(status, StatusCode::NOT_FOUND);

    cleanup_phone(&app, &phone).await;
    cleanup_phone(&app, &other).await;
    let _ = sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(product)
        .execute(&app.pool)
        .await;
}

#[tokio::test]
async fn session_cookie_is_not_stored_in_plaintext() {
    let app = setup().await;
    let phone = test_phone();
    let cookie = customer_cookie(&app, &phone).await;
    let token = cookie.strip_prefix("session=").unwrap_or(&cookie);
    let stored: Option<String> = sqlx::query_scalar("SELECT token FROM sessions WHERE token = $1")
        .bind(token)
        .fetch_optional(&app.pool)
        .await
        .unwrap();
    assert!(stored.is_none(), "raw session token must not be stored");

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn inactive_account_cannot_sign_in() {
    let app = setup().await;
    let email = format!("{}@example.test", unique("inactive"));
    let hash = fikra_store_rust::infrastructure::security::hash_secret("admin12345").unwrap();
    sqlx::query(
        "INSERT INTO users (id, email, password_hash, full_name, phone, role, is_active)
         VALUES ($1,$2,$3,'Inactive','','admin',FALSE)",
    )
    .bind(Uuid::new_v4())
    .bind(&email)
    .bind(hash)
    .execute(&app.pool)
    .await
    .unwrap();

    let (status, body, cookie) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "admin12345" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    assert_eq!(body["code"], "unauthorized");
    assert!(cookie.is_none());
}
