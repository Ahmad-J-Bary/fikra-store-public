mod common;

use axum::http::{Method, StatusCode};
use common::{cleanup_phone, send, setup, test_phone, unique};
use fikra_store_rust::adapters::http::openapi::openapi_document;
use serde_json::json;

#[test]
fn openapi_lists_live_auth_and_order_routes() {
    let document = openapi_document();
    assert_eq!(document["openapi"], "3.0.3");
    assert!(document["paths"]["/api/v1/auth/login"].is_object());
    assert!(document["paths"]["/api/v1/orders"].is_object());
    assert!(document["components"]["schemas"]["ErrorEnvelope"].is_object());
    assert!(document["components"]["securitySchemes"]["bearerAuth"].is_object());
}

#[test]
fn openapi_health_is_plain_text() {
    let document = openapi_document();
    assert_eq!(
        document["paths"]["/health"]["get"]["responses"]["200"]["content"]["text/plain"]["schema"]
            ["type"],
        "string"
    );
}

#[test]
fn openapi_product_list_is_an_array_of_products() {
    let document = openapi_document();
    let schema = &document["paths"]["/api/v1/products"]["get"]["responses"]["200"]["content"]["application/json"]
        ["schema"];
    assert_eq!(schema["type"], "array");
    assert_eq!(schema["items"]["$ref"], "#/components/schemas/Product");
    assert!(document["components"]["schemas"]["Product"]["properties"]["priceUsd"].is_object());
}

#[test]
fn openapi_login_returns_auth_response() {
    let document = openapi_document();
    assert_eq!(
        document["paths"]["/api/v1/auth/login"]["post"]["responses"]["200"]["content"]["application/json"]
            ["schema"]["$ref"],
        "#/components/schemas/AuthResponse"
    );
    assert!(document["paths"]["/api/v1/auth/login"]["post"]["requestBody"].is_object());
}

#[test]
fn openapi_order_list_is_an_array_of_orders() {
    let document = openapi_document();
    let schema = &document["paths"]["/api/v1/orders"]["get"]["responses"]["200"]["content"]["application/json"]
        ["schema"];
    assert_eq!(schema["type"], "array");
    assert_eq!(schema["items"]["$ref"], "#/components/schemas/Order");
    assert!(document["components"]["schemas"]["Order"]["properties"]["totalUsd"].is_object());
}

#[test]
fn openapi_home_returns_home_payload() {
    let document = openapi_document();
    assert_eq!(
        document["paths"]["/api/v1/home"]["get"]["responses"]["200"]["content"]["application/json"]
            ["schema"]["$ref"],
        "#/components/schemas/HomePayload"
    );
    assert!(document["components"]["schemas"]["HomePayload"]["properties"]["banners"].is_object());
}

#[tokio::test]
async fn error_envelope_keeps_legacy_fields_and_adds_messages() {
    let app = setup().await;
    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": "missing@example.test", "password": "wrong-password" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    assert_eq!(body["success"], false);
    assert_eq!(body["code"], "unauthorized");
    assert!(body["error"].as_str().is_some());
    assert!(body["messages"]["ar"].as_str().is_some());
    assert!(body["messages"]["en"].as_str().is_some());
}

#[tokio::test]
async fn token_mode_returns_a_bearer_session_without_breaking_cookie_login() {
    let app = setup().await;
    let phone = test_phone();
    let email = format!("{}@example.test", unique("token"));

    let (status, body, cookie) = send(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "email": email,
            "password": "customer12",
            "full_name": "تطبيق",
            "phone": phone,
            "client_mode": "token",
        })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert!(cookie.is_none(), "token mode must not set the web cookie");
    let token = body["token"].as_str().expect("token mode returns a token");

    let request = axum::http::Request::builder()
        .method(Method::GET)
        .uri("/api/v1/auth/me")
        .header("authorization", format!("Bearer {token}"))
        .body(axum::body::Body::empty())
        .unwrap();
    let response = tower::ServiceExt::oneshot(app.router.clone(), request)
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);

    cleanup_phone(&app, &phone).await;
}

#[test]
fn openapi_every_operation_has_summary_and_200_schema() {
    let document = openapi_document();
    let paths = document["paths"].as_object().expect("paths object");
    let mut op_count = 0usize;
    for (path, item) in paths {
        let methods = item.as_object().expect("path item object");
        for (method, op) in methods {
            op_count += 1;
            assert!(
                op["summary"].as_str().is_some_and(|s| !s.is_empty()),
                "{method} {path} missing summary"
            );
            assert!(
                op["responses"]["200"]["content"].is_object(),
                "{method} {path} missing 200 content"
            );
        }
    }
    assert!(op_count >= 60, "expected >= 60 operations, got {op_count}");
}

#[test]
fn openapi_declares_pagination_and_idempotency_and_health_503() {
    let document = openapi_document();
    for path in [
        "/api/v1/products",
        "/api/v1/orders",
        "/api/v1/admin/orders",
        "/api/v1/admin/customers",
        "/api/v1/admin/marketers",
    ] {
        let params = document["paths"][path]["get"]["parameters"]
            .as_array()
            .unwrap_or_else(|| panic!("{path} missing query parameters"));
        assert!(
            params.iter().any(|p| p["name"] == "limit"),
            "{path} missing limit"
        );
        assert!(
            params.iter().any(|p| p["name"] == "offset"),
            "{path} missing offset"
        );
    }
    let post_params = document["paths"]["/api/v1/orders"]["post"]["parameters"]
        .as_array()
        .expect("POST /api/v1/orders parameters");
    assert!(
        post_params
            .iter()
            .any(|p| p["name"] == "Idempotency-Key" && p["in"] == "header")
    );
    assert!(document["paths"]["/health"]["get"]["responses"]["503"].is_object());
    assert!(document["paths"]["/api/health"]["get"]["responses"]["503"].is_object());
}

#[tokio::test]
async fn health_returns_503_when_database_is_missing() {
    let state = fikra_store_rust::state::AppState::new(
        None,
        fikra_store_rust::config::AppConfig::default(),
    );
    let app = fikra_store_rust::adapters::http::router::router(state);
    for uri in ["/health", "/api/health"] {
        let request = axum::http::Request::builder()
            .method(Method::GET)
            .uri(uri)
            .body(axum::body::Body::empty())
            .unwrap();
        let response = tower::ServiceExt::oneshot(app.clone(), request)
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::SERVICE_UNAVAILABLE, "{uri}");
    }
}

#[tokio::test]
async fn origin_check_allows_login_with_stale_cookie_and_foreign_origin() {
    let state = fikra_store_rust::state::AppState::new(
        None,
        fikra_store_rust::config::AppConfig::default(),
    );
    let app = fikra_store_rust::adapters::http::router::router(state);
    let request = axum::http::Request::builder()
        .method(Method::POST)
        .uri("/api/v1/auth/login")
        .header("cookie", "session=stale-token")
        .header("origin", "https://evil.example")
        .header("content-type", "application/json")
        .body(axum::body::Body::from(
            r#"{"email":"a@b.c","password":"password1"}"#,
        ))
        .unwrap();
    let response = tower::ServiceExt::oneshot(app, request).await.unwrap();
    assert_ne!(response.status(), StatusCode::FORBIDDEN);
}

#[tokio::test]
async fn origin_check_blocks_cross_site_cookie_mutation() {
    let state = fikra_store_rust::state::AppState::new(
        None,
        fikra_store_rust::config::AppConfig::default(),
    );
    let app = fikra_store_rust::adapters::http::router::router(state);
    let request = axum::http::Request::builder()
        .method(Method::POST)
        .uri("/api/v1/orders")
        .header("cookie", "session=fake-token")
        .header("origin", "https://evil.example")
        .header("content-type", "application/json")
        .body(axum::body::Body::from("{}"))
        .unwrap();
    let response = tower::ServiceExt::oneshot(app, request).await.unwrap();
    assert_eq!(response.status(), StatusCode::FORBIDDEN);
}

#[tokio::test]
async fn origin_check_blocks_cross_site_admin_cookie_mutation() {
    let state = fikra_store_rust::state::AppState::new(
        None,
        fikra_store_rust::config::AppConfig::default(),
    );
    let app = fikra_store_rust::adapters::http::router::router(state);
    let request = axum::http::Request::builder()
        .method(Method::POST)
        .uri("/api/v1/admin/orders")
        .header("cookie", "admin_session=fake-token")
        .header("origin", "https://evil.example")
        .header("content-type", "application/json")
        .body(axum::body::Body::from("{}"))
        .unwrap();
    let response = tower::ServiceExt::oneshot(app, request).await.unwrap();
    assert_eq!(response.status(), StatusCode::FORBIDDEN);
}

#[tokio::test]
async fn origin_check_allows_split_storefront_and_admin_origins() {
    let state = fikra_store_rust::state::AppState::new(
        None,
        fikra_store_rust::config::AppConfig::default(),
    );
    for (origin, cookie) in [
        ("http://127.0.0.1:8090", "session=fake-token"),
        ("http://localhost:8090", "session=fake-token"),
        ("http://127.0.0.1:8091", "admin_session=fake-token"),
        ("http://localhost:8091", "admin_session=fake-token"),
    ] {
        let app = fikra_store_rust::adapters::http::router::router(state.clone());
        let request = axum::http::Request::builder()
            .method(Method::POST)
            .uri("/api/v1/auth/login")
            .header("cookie", cookie)
            .header("origin", origin)
            .header("content-type", "application/json")
            .body(axum::body::Body::from(
                r#"{"email":"a@b.c","password":"password1"}"#,
            ))
            .unwrap();
        let response = tower::ServiceExt::oneshot(app, request).await.unwrap();
        assert_ne!(
            response.status(),
            StatusCode::FORBIDDEN,
            "login from {origin} must not be origin-blocked"
        );
    }
}

#[tokio::test]
async fn origin_check_allows_admin_app_origin() {
    let state = fikra_store_rust::state::AppState::new(
        None,
        fikra_store_rust::config::AppConfig::default(),
    );
    let app = fikra_store_rust::adapters::http::router::router(state);
    let request = axum::http::Request::builder()
        .method(Method::POST)
        .uri("/api/v1/auth/admin/logout")
        .header("cookie", "admin_session=fake-token")
        .header("origin", "http://127.0.0.1:8091")
        .body(axum::body::Body::empty())
        .unwrap();
    let response = tower::ServiceExt::oneshot(app, request).await.unwrap();
    assert_ne!(response.status(), StatusCode::FORBIDDEN);
}

#[tokio::test]
async fn validation_error_populates_field_errors() {
    let app = setup().await;
    let phone = test_phone();
    let email = format!("{}@example.test", unique("fielderr"));

    let (status, _, cookie) = send(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "email": email,
            "password": "customer12",
            "full_name": "اختبار",
            "phone": phone,
        })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(json!({
            "items": [],
            "name": "اختبار",
            "phone": phone,
            "city": "إدلب",
            "address": "الشارع الرئيسي"
        })),
        cookie.as_deref(),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "{body}");
    assert!(body["field_errors"]["items"]["en"].is_array(), "{body}");
    assert!(body["field_errors"]["items"]["ar"].is_array(), "{body}");

    cleanup_phone(&app, &phone).await;
}
