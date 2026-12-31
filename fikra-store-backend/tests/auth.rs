mod common;

use axum::http::{Method, StatusCode};
use common::{
    cleanup_phone, customer_cookie, send, send_with_set_cookie, setup, test_phone, unique,
};
use serde_json::json;
use uuid::Uuid;

#[tokio::test]
async fn register_requires_phone_and_opens_a_session() {
    let app = setup().await;
    let phone = test_phone();
    let email = format!("{}@example.test", unique("reg"));

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "email": email,
            "password": "customer12",
            "full_name": "سارة",
            "phone": "12",
        })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["code"], "validation_error");

    let (status, body, cookie) = send(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "email": email,
            "password": "customer12",
            "full_name": "سارة",
            "phone": phone,
        })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(body["user"]["role"], "customer");
    assert_eq!(body["user"]["phone"], phone);
    let cookie = cookie.expect("session cookie");

    let (status, me, _) = send(&app, Method::GET, "/api/v1/auth/me", None, Some(&cookie)).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(me["user"]["email"], email);

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn register_remember_me_sets_the_cookie_lifetime() {
    let app = setup().await;
    let phone = test_phone();
    let email = format!("{}@example.test", unique("regremember"));

    let (status, body, _, remembered) = send_with_set_cookie(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "email": email,
            "password": "customer12",
            "full_name": "سارة",
            "phone": phone,
            "remember": true,
        })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let remembered = remembered.expect("remember cookie");
    assert!(
        remembered.contains("Max-Age=2592000"),
        "register remember me keeps the cookie for 30 days: {remembered}"
    );

    let short_phone = test_phone();
    let short_email = format!("{}@example.test", unique("regshort"));
    let (status, body, _, short) = send_with_set_cookie(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "email": short_email,
            "password": "customer12",
            "full_name": "سارة",
            "phone": short_phone,
            "remember": false,
        })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let short = short.expect("session cookie");
    assert!(
        !short.contains("Max-Age="),
        "unchecked register remember me is a browser-session cookie: {short}"
    );

    cleanup_phone(&app, &phone).await;
    cleanup_phone(&app, &short_phone).await;
}

#[tokio::test]
async fn login_and_remember_me_set_the_cookie_lifetime() {
    let app = setup().await;
    let phone = test_phone();
    let email = format!("{}@example.test", unique("login"));
    send(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "email": email,
            "password": "customer12",
            "full_name": "سارة",
            "phone": phone,
        })),
        None,
    )
    .await;

    let (status, _, _, remembered) = send_with_set_cookie(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "customer12", "remember": true })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let remembered = remembered.expect("remember cookie");
    assert!(
        remembered.contains("Max-Age=2592000"),
        "remember me keeps the cookie for 30 days: {remembered}"
    );

    let (status, _, _, short) = send_with_set_cookie(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "customer12", "remember": false })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let short = short.expect("session cookie");
    assert!(
        !short.contains("Max-Age="),
        "unchecked remember me is a browser-session cookie: {short}"
    );

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn forgot_password_hides_unknown_emails_and_resets_a_known_one() {
    let app = setup().await;
    let phone = test_phone();
    let email = format!("{}@example.test", unique("reset"));
    send(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "email": email,
            "password": "customer12",
            "full_name": "سارة",
            "phone": phone,
        })),
        None,
    )
    .await;

    let (status, unknown, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/password/forgot",
        Some(json!({ "email": "nobody@example.test" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(unknown["success"], true);
    assert!(unknown.get("resetUrl").is_none());

    let (status, forgot, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/password/forgot",
        Some(json!({ "email": email })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let reset_url = forgot["resetUrl"]
        .as_str()
        .expect("development without SMTP returns the reset link");
    let token = reset_url
        .split("token=")
        .nth(1)
        .expect("reset link carries the token");

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/password/reset",
        Some(json!({ "token": token, "password": "newpass12" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "customer12" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, body, cookie) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "newpass12" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert!(cookie.is_some());

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/password/reset",
        Some(json!({ "token": token, "password": "another12" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);

    cleanup_phone(&app, &phone).await;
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
async fn marketer_applies_and_signs_in_with_email() {
    let app = setup().await;
    let phone = test_phone();
    let email = format!("{}@example.test", unique("marketer"));

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/marketers/apply",
        Some(marketer_apply_body()),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, body, cookie) = send(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "email": email,
            "password": "customer12",
            "full_name": "مسوق",
            "phone": phone,
        })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let cookie = cookie.expect("customer session");

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/marketers/apply",
        Some(json!({
            "channels": ["instagram"],
            "methods": [{ "k": "shamcash", "details": { "number": "" } }],
            "fav": "shamcash",
            "agree": true
        })),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "{body}");

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/marketers/apply",
        Some(marketer_apply_body()),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(body["status"], "pending");
    assert_eq!(body["phone"], phone);

    let (status, me, _) = send(&app, Method::GET, "/api/v1/auth/me", None, Some(&cookie)).await;
    assert_eq!(status, StatusCode::OK, "{me}");
    assert_eq!(me["user"]["role"], "marketer");
    assert_eq!(me["user"]["id"], body["id"]);

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/marketers/login",
        Some(json!({ "email": email, "password": "wrong-pass" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, login, cookie) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "customer12", "remember": true })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{login}");
    assert_eq!(login["user"]["role"], "marketer");
    let cookie = cookie.expect("marketer session");

    let (status, profile, _) = send(
        &app,
        Method::GET,
        "/api/v1/marketers/me",
        None,
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(profile["phone"], phone);

    let (status, me, _) = send(
        &app,
        Method::POST,
        "/api/v1/marketers/login",
        Some(json!({ "email": email, "password": "customer12", "remember": true })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{me}");

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn signed_in_customer_can_apply_as_marketer() {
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
    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn change_password_rejects_a_guest() {
    let app = setup().await;
    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/password/change",
        Some(json!({
            "current_password": "customer12",
            "new_password": "changed12",
        })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED, "{body}");
}

#[tokio::test]
async fn change_password_rejects_a_wrong_current_password() {
    let app = setup().await;
    let phone = test_phone();
    let email = format!("{}@example.test", unique("changewrong"));
    let (status, body, cookie) = send(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "email": email,
            "password": "customer12",
            "full_name": "سارة",
            "phone": phone,
        })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let cookie = cookie.expect("session cookie");

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/password/change",
        Some(json!({
            "current_password": "wrong-pass",
            "new_password": "changed12",
        })),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED, "{body}");

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "customer12" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn change_password_rejects_a_short_or_unchanged_password() {
    let app = setup().await;
    let phone = test_phone();
    let email = format!("{}@example.test", unique("changeshort"));
    let (status, body, cookie) = send(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "email": email,
            "password": "customer12",
            "full_name": "سارة",
            "phone": phone,
        })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let cookie = cookie.expect("session cookie");

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/password/change",
        Some(json!({
            "current_password": "customer12",
            "new_password": "short",
        })),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "{body}");

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/password/change",
        Some(json!({
            "current_password": "customer12",
            "new_password": "customer12",
        })),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "{body}");

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn change_password_updates_login_and_rotates_sessions() {
    let app = setup().await;
    let phone = test_phone();
    let email = format!("{}@example.test", unique("changeok"));
    let (status, body, first) = send(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        Some(json!({
            "email": email,
            "password": "customer12",
            "full_name": "سارة",
            "phone": phone,
        })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let first = first.expect("first session");

    let (status, _, second) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "customer12" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let second = second.expect("second session");

    let (status, forgot, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/password/forgot",
        Some(json!({ "email": email })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{forgot}");
    let reset_token = forgot["resetUrl"]
        .as_str()
        .and_then(|url| url.split("token=").nth(1))
        .expect("reset token")
        .to_string();

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/password/change",
        Some(json!({
            "current_password": "customer12",
            "new_password": "changed12",
        })),
        Some(&first),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");

    let (status, me, _) = send(&app, Method::GET, "/api/v1/auth/me", None, Some(&first)).await;
    assert_eq!(status, StatusCode::OK, "{me}");
    assert_eq!(me["user"]["email"], email);
    let (status, _, _) = send(&app, Method::GET, "/api/v1/auth/me", None, Some(&second)).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "customer12" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "changed12" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/password/reset",
        Some(json!({ "token": reset_token, "password": "another12" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST, "{body}");

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn admin_can_change_password() {
    let app = setup().await;
    let email = format!("{}@example.test", unique("adminchange"));
    let hash = fikra_store_rust::infrastructure::security::hash_secret("admin12345").unwrap();
    sqlx::query(
        "INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES ($1,$2,$3,'Admin','','admin')",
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
    assert_eq!(status, StatusCode::OK, "{body}");
    let cookie = cookie.expect("admin session");

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/admin/password/change",
        Some(json!({
            "current_password": "admin12345",
            "new_password": "admin54321",
        })),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");

    let (status, me, _) = send(
        &app,
        Method::GET,
        "/api/v1/auth/admin/me",
        None,
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{me}");
    assert_eq!(me["user"]["role"], "admin");

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "admin12345" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "admin54321" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
}

#[tokio::test]
async fn otp_routes_are_gone() {
    let app = setup().await;
    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/otp/request",
        Some(json!({ "phone": test_phone() })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::NOT_FOUND);
}
