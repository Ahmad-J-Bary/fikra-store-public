mod common;

use axum::http::{Method, StatusCode};
use common::{admin_cookie, send, setup};
use serde_json::json;

#[tokio::test]
async fn public_home_starts_without_demo_banners() {
    let app = setup().await;
    let (status, body, _) = send(&app, Method::GET, "/api/v1/home", None, None).await;
    assert_eq!(status, StatusCode::OK);
    let banners = body["banners"].as_array().expect("banners");
    assert!(
        banners
            .iter()
            .all(|item| item["id"] != "b1" && item["id"] != "b2" && item["id"] != "b3")
    );
    assert_eq!(body["sections"]["hero"], true);
}

#[tokio::test]
async fn guest_cannot_write_banners() {
    let app = setup().await;
    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/admin/banners",
        Some(json!({ "href": "/shop", "title": { "ar": "تجربة" } })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn admin_can_create_and_public_home_shows_the_slide() {
    let app = setup().await;
    let cookie = admin_cookie(&app).await;
    let id = format!("test-{}", uuid::Uuid::new_v4().simple());
    let (status, created, _) = send(
        &app,
        Method::POST,
        "/api/v1/admin/banners",
        Some(json!({
            "id": id,
            "href": "/shop?offers=1",
            "title": { "ar": "عرض تجريبي" },
            "body": { "ar": "نص الشريحة" },
            "active": true
        })),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{created}");
    assert_eq!(created["id"], id);

    let (status, body, _) = send(&app, Method::GET, "/api/v1/home", None, None).await;
    assert_eq!(status, StatusCode::OK);
    let banners = body["banners"].as_array().expect("banners");
    assert!(banners.iter().any(|item| item["id"] == id));

    let (status, _, _) = send(
        &app,
        Method::DELETE,
        &format!("/api/v1/admin/banners/{id}"),
        None,
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
}

#[tokio::test]
async fn banner_href_must_stay_inside_the_store() {
    let app = setup().await;
    let cookie = admin_cookie(&app).await;
    let (status, _, _) = send(
        &app,
        Method::POST,
        "/api/v1/admin/banners",
        Some(json!({ "href": "https://example.com", "title": { "ar": "خارجي" } })),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
}
