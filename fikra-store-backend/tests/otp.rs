mod common;

use axum::http::{Method, StatusCode};
use common::{cleanup_phone, send, setup, test_phone};
use serde_json::json;

#[tokio::test]
async fn full_otp_flow_opens_a_session_once() {
    let app = setup().await;
    let phone = test_phone();

    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/otp/request",
        Some(json!({ "phone": phone })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let code = app.otp.code_for(&phone).expect("code generated");
    assert_eq!(code.len(), 6);

    let (status, body, cookie) = send(
        &app,
        Method::POST,
        "/api/v1/auth/otp/verify",
        Some(json!({ "phone": phone, "code": code })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["success"], true);
    assert_eq!(body["user"]["role"], "customer");
    let cookie = cookie.expect("session cookie");

    let (status, me, _) = send(&app, Method::GET, "/api/v1/auth/me", None, Some(&cookie)).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(me["user"]["phone"], phone);

    // The same code cannot be used a second time.
    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/otp/verify",
        Some(json!({ "phone": phone, "code": code })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn wrong_code_counts_attempts_and_locks_the_challenge() {
    let app = setup().await;
    let phone = test_phone();
    send(
        &app,
        Method::POST,
        "/api/v1/auth/otp/request",
        Some(json!({ "phone": phone })),
        None,
    )
    .await;
    let code = app.otp.code_for(&phone).unwrap();
    let wrong = if code == "000000" { "111111" } else { "000000" };

    for _ in 0..5 {
        let (status, _, _) = send(
            &app,
            Method::POST,
            "/api/v1/auth/otp/verify",
            Some(json!({ "phone": phone, "code": wrong })),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::BAD_REQUEST);
    }

    // After five wrong tries even the right code is refused.
    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/otp/verify",
        Some(json!({ "phone": phone, "code": code })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn expired_code_is_refused() {
    let app = setup().await;
    let phone = test_phone();
    send(
        &app,
        Method::POST,
        "/api/v1/auth/otp/request",
        Some(json!({ "phone": phone })),
        None,
    )
    .await;
    let code = app.otp.code_for(&phone).unwrap();
    sqlx::query(
        "UPDATE otp_challenges SET expires_at = now() - interval '1 minute' WHERE phone = $1",
    )
    .bind(&phone)
    .execute(&app.pool)
    .await
    .unwrap();

    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/otp/verify",
        Some(json!({ "phone": phone, "code": code })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["success"], false);

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn resend_waits_for_the_cooldown() {
    let app = setup().await;
    let phone = test_phone();
    let body = json!({ "phone": phone });
    let (first, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/otp/request",
        Some(body.clone()),
        None,
    )
    .await;
    assert_eq!(first, StatusCode::OK);
    let (second, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/otp/request",
        Some(body),
        None,
    )
    .await;
    assert_eq!(second, StatusCode::BAD_REQUEST);

    cleanup_phone(&app, &phone).await;
}

#[tokio::test]
async fn verify_without_request_is_refused() {
    let app = setup().await;
    let phone = test_phone();
    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/auth/otp/verify",
        Some(json!({ "phone": phone, "code": "123456" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    cleanup_phone(&app, &phone).await;
}
