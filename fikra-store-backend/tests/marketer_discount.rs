mod common;

use axum::http::{Method, StatusCode};
use common::{
    admin_cookie, cleanup_phone, customer_cookie, insert_product, send, setup, test_phone, unique,
};
use serde_json::json;

fn apply_body() -> serde_json::Value {
    json!({
        "channels": ["instagram"],
        "link": "instagram.com/test",
        "note": "",
        "methods": [{ "k": "cash", "details": { "number": "" } }],
        "fav": "cash",
        "agree": true
    })
}

fn order_body(product_id: &str, phone: &str, expected_total: f64) -> serde_json::Value {
    json!({
        "items": [{ "product_id": product_id, "qty": 1 }],
        "name": "مشتري اختبار",
        "phone": phone,
        "city": "دمشق",
        "address": "شارع الاختبار",
        "expected_total": expected_total
    })
}

async fn active_marketer(
    app: &common::TestApp,
    phone: &str,
    code: &str,
    personal_pct: f64,
    personal_enabled: bool,
    code_ends_at: Option<&str>,
) -> String {
    let cookie = customer_cookie(app, phone).await;
    let (status, body, _) = send(
        app,
        Method::POST,
        "/api/v1/marketers/apply",
        Some(apply_body()),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let id = body["id"].as_str().unwrap().to_string();
    let admin = admin_cookie(app).await;
    let (status, approved, _) = send(
        app,
        Method::POST,
        &format!("/api/v1/admin/marketers/{id}/approve"),
        Some(json!({
            "code": code,
            "customer_discount_pct": 10.0,
            "commission_pct": 5.0,
            "personal_discount_pct": personal_pct,
            "personal_discount_enabled": personal_enabled,
            "code_active": true,
            "code_ends_at": code_ends_at
        })),
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{approved}");
    cookie
}

#[tokio::test]
async fn active_marketer_gets_personal_discount() {
    let app = setup().await;
    let phone = test_phone();
    let code = unique("MK");
    let cookie = active_marketer(&app, &phone, &code, 10.0, true, None).await;
    let product = insert_product(&app, "available", 20.0).await;

    let (status, order, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(order_body(&product.to_string(), &phone, 18.0)),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{order}");
    assert_eq!(order["totalUsd"], 18.0);
    assert_eq!(order["personalDiscountPct"], 10.0);
    assert_eq!(order["personalDiscountUsd"], 2.0);
    assert_eq!(order["couponDiscountUsd"], 0.0);
    assert!(order["marketerId"].is_null());
    assert_eq!(order["commissionUsd"], 0.0);

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn disabled_personal_discount_is_not_applied() {
    let app = setup().await;
    let phone = test_phone();
    let code = unique("MK");
    let cookie = active_marketer(&app, &phone, &code, 10.0, false, None).await;
    let product = insert_product(&app, "available", 20.0).await;

    let (status, order, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(order_body(&product.to_string(), &phone, 20.0)),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{order}");
    assert_eq!(order["totalUsd"], 20.0);
    assert_eq!(order["personalDiscountUsd"], 0.0);

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn customer_valid_code_still_gets_referral_discount() {
    let app = setup().await;
    let marketer_phone = test_phone();
    let customer_phone = test_phone();
    let code = unique("MK");
    let _marketer = active_marketer(&app, &marketer_phone, &code, 0.0, false, None).await;
    let cookie = customer_cookie(&app, &customer_phone).await;
    let product = insert_product(&app, "available", 20.0).await;

    let mut body = order_body(&product.to_string(), &customer_phone, 18.0);
    body["discount_code"] = json!(code);
    let (status, order, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{order}");
    assert_eq!(order["totalUsd"], 18.0);
    assert_eq!(order["couponDiscountUsd"], 2.0);
    assert_eq!(order["personalDiscountUsd"], 0.0);
    assert_eq!(order["commissionUsd"], 0.9);

    cleanup_phone(&app, &customer_phone).await;
    cleanup_phone(&app, &marketer_phone).await;
}

#[tokio::test]
async fn expired_code_is_rejected() {
    let app = setup().await;
    let marketer_phone = test_phone();
    let customer_phone = test_phone();
    let code = unique("MK");
    let _marketer = active_marketer(
        &app,
        &marketer_phone,
        &code,
        0.0,
        false,
        Some("2020-01-01T00:00:00Z"),
    )
    .await;
    let cookie = customer_cookie(&app, &customer_phone).await;
    let product = insert_product(&app, "available", 20.0).await;

    let (status, lookup, _) = send(
        &app,
        Method::GET,
        &format!("/api/v1/marketers/code/{code}"),
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "{lookup}");
    assert_eq!(lookup["code"], "coupon_expired");

    let mut body = order_body(&product.to_string(), &customer_phone, 18.0);
    body["discount_code"] = json!(code);
    let (status, error, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "{error}");
    assert_eq!(error["code"], "coupon_expired");

    cleanup_phone(&app, &customer_phone).await;
    cleanup_phone(&app, &marketer_phone).await;
}

#[tokio::test]
async fn merchant_cannot_use_a_discount_code() {
    let app = setup().await;
    let marketer_phone = test_phone();
    let half_phone = test_phone();
    let wholesale_phone = test_phone();
    let code = unique("MK");
    let _marketer = active_marketer(&app, &marketer_phone, &code, 0.0, false, None).await;
    let half_cookie = customer_cookie(&app, &half_phone).await;
    let wholesale_cookie = customer_cookie(&app, &wholesale_phone).await;
    let admin = admin_cookie(&app).await;
    let product = insert_product(&app, "available", 20.0).await;
    sqlx::query(
        "UPDATE products SET half_wholesale_price_usd = 16, wholesale_price_usd = 12 WHERE id = $1",
    )
    .bind(product)
    .execute(&app.pool)
    .await
    .unwrap();

    for (phone, cookie, tier) in [
        (&half_phone, &half_cookie, "half"),
        (&wholesale_phone, &wholesale_cookie, "wholesale"),
    ] {
        let (status, body, _) = send(
            &app,
            Method::POST,
            "/api/v1/admin/customers/tiers",
            Some(json!({ "phone": phone, "tier": tier })),
            Some(&admin),
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{body}");

        let (status, lookup, _) = send(
            &app,
            Method::GET,
            &format!("/api/v1/marketers/code/{code}"),
            None,
            Some(cookie),
        )
        .await;
        assert_eq!(status, StatusCode::BAD_REQUEST, "{lookup}");
        assert_eq!(lookup["code"], "invalid_coupon");

        let expected = if tier == "half" { 16.0 } else { 12.0 };
        let mut body = order_body(&product.to_string(), phone, expected);
        // حماة has no delivery fee, so the expected total stays the merchant price.
        body["city"] = json!("حماة");
        body["discount_code"] = json!(code);
        let (status, error, _) = send(
            &app,
            Method::POST,
            "/api/v1/orders",
            Some(body),
            Some(cookie),
        )
        .await;
        assert_eq!(status, StatusCode::BAD_REQUEST, "{error}");
        assert_eq!(error["code"], "invalid_coupon");

        let mut plain = order_body(&product.to_string(), phone, expected);
        plain["city"] = json!("حماة");
        let (status, order, _) = send(
            &app,
            Method::POST,
            "/api/v1/orders",
            Some(plain),
            Some(cookie),
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{order}");
        assert_eq!(order["couponDiscountUsd"], 0.0);
        assert_eq!(order["totalUsd"], expected);
    }

    let (status, guest, _) = send(
        &app,
        Method::GET,
        &format!("/api/v1/marketers/code/{code}"),
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{guest}");

    cleanup_phone(&app, &half_phone).await;
    cleanup_phone(&app, &wholesale_phone).await;
    cleanup_phone(&app, &marketer_phone).await;
}

#[tokio::test]
async fn marketer_cannot_send_a_discount_code() {
    let app = setup().await;
    let phone = test_phone();
    let other_phone = test_phone();
    let code = unique("MK");
    let other_code = unique("MK");
    let cookie = active_marketer(&app, &phone, &code, 10.0, true, None).await;
    let _other = active_marketer(&app, &other_phone, &other_code, 0.0, false, None).await;
    let product = insert_product(&app, "available", 20.0).await;

    let (status, lookup, _) = send(
        &app,
        Method::GET,
        &format!("/api/v1/marketers/code/{other_code}"),
        None,
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "{lookup}");
    assert_eq!(lookup["code"], "invalid_coupon");

    let mut body = order_body(&product.to_string(), &phone, 18.0);
    body["discount_code"] = json!(other_code);
    let (status, error, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "{error}");
    assert_eq!(error["code"], "invalid_coupon");

    cleanup_phone(&app, &phone).await;
    cleanup_phone(&app, &other_phone).await;
}

#[tokio::test]
async fn marketer_expected_total_still_blocks_tampering() {
    let app = setup().await;
    let phone = test_phone();
    let code = unique("MK");
    let cookie = active_marketer(&app, &phone, &code, 10.0, true, None).await;
    let product = insert_product(&app, "available", 20.0).await;

    let (status, error, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(order_body(&product.to_string(), &phone, 20.0)),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::CONFLICT, "{error}");
    assert_eq!(error["code"], "total_mismatch");

    cleanup_phone(&app, &phone).await;
}
