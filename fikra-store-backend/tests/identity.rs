mod common;

use axum::http::{Method, StatusCode};
use common::{admin_cookie, cleanup_phone, customer_cookie, send, setup, test_phone, unique};
use serde_json::json;
use uuid::Uuid;

#[tokio::test]
async fn admin_login_opens_a_session() {
    let app = setup().await;
    let email = format!("{}@example.test", unique("login"));
    let hash = fikra_store_rust::infrastructure::security::hash_secret("admin12345").unwrap();
    sqlx::query("INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES ($1,$2,$3,'Admin','','admin')")
        .bind(Uuid::new_v4())
        .bind(&email)
        .bind(hash)
        .execute(&app.pool)
        .await
        .unwrap();

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "wrong-password" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    assert_eq!(body["code"], "unauthorized");

    let (status, body, cookie) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "admin12345" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["success"], true);
    assert_eq!(body["user"]["role"], "admin");
    let cookie = cookie.expect("session cookie");

    let (status, me, _) = send(
        &app,
        Method::GET,
        "/api/v1/auth/admin/me",
        None,
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(me["user"]["email"], email);
}

#[tokio::test]
async fn expired_session_is_rejected() {
    let app = setup().await;
    let email = format!("{}@example.test", unique("expired"));
    let id = Uuid::new_v4();
    sqlx::query("INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES ($1,$2,'!no-login','Expired','','customer')")
        .bind(id)
        .bind(&email)
        .execute(&app.pool)
        .await
        .unwrap();
    let token = unique("expired-token-");
    sqlx::query("INSERT INTO sessions (token, user_id, expires_at) VALUES ($1,$2, now() - interval '1 hour')")
        .bind(&token)
        .bind(id)
        .execute(&app.pool)
        .await
        .unwrap();

    let cookie = format!("session={token}");
    let (status, body, _) = send(&app, Method::GET, "/api/v1/auth/me", None, Some(&cookie)).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    assert_eq!(body["code"], "unauthorized");
}

#[tokio::test]
async fn customer_is_blocked_from_admin_routes() {
    let app = setup().await;
    let phone = test_phone();
    let cookie = customer_cookie(&app, &phone).await;

    let (status, body, _) = send(
        &app,
        Method::GET,
        "/api/v1/admin/customers",
        None,
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    assert_eq!(body["code"], "unauthorized");

    let (status, _, _) = send(
        &app,
        Method::GET,
        "/api/v1/admin/orders",
        None,
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn guest_cannot_read_admin_routes() {
    let app = setup().await;
    let (status, _, _) = send(&app, Method::GET, "/api/v1/admin/users", None, None).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    let (status, _, _) = send(&app, Method::GET, "/api/v1/admin/orders", None, None).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn admin_login_sets_admin_cookie_and_store_me_ignores_it() {
    let app = setup().await;
    let email = format!("{}@example.test", unique("admin-cookie"));
    let hash = fikra_store_rust::infrastructure::security::hash_secret("admin12345").unwrap();
    sqlx::query("INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES ($1,$2,$3,'Admin','','admin')")
        .bind(Uuid::new_v4())
        .bind(&email)
        .bind(hash)
        .execute(&app.pool)
        .await
        .unwrap();

    let (status, _, cookie) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "admin12345" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let cookie = cookie.expect("admin login sets a cookie");
    assert!(
        cookie.starts_with("admin_session="),
        "admin login must set admin_session, got {cookie}"
    );

    let (status, _, _) = send(&app, Method::GET, "/api/v1/auth/me", None, Some(&cookie)).await;
    assert_eq!(
        status,
        StatusCode::UNAUTHORIZED,
        "store /auth/me must ignore the admin cookie"
    );

    let (status, me, _) = send(
        &app,
        Method::GET,
        "/api/v1/auth/admin/me",
        None,
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(me["user"]["role"], "admin");
}

#[tokio::test]
async fn store_cookie_cannot_open_admin_routes() {
    let app = setup().await;
    let phone = test_phone();
    let cookie = customer_cookie(&app, &phone).await;
    assert!(cookie.starts_with("session="));

    let (status, _, _) = send(
        &app,
        Method::GET,
        "/api/v1/admin/users",
        None,
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn admin_can_list_users() {
    let app = setup().await;
    let cookie = admin_cookie(&app).await;
    let (status, body, _) = send(
        &app,
        Method::GET,
        "/api/v1/admin/users",
        None,
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert!(body.is_array());
}
