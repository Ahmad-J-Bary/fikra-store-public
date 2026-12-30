mod common;

use axum::http::{Method, StatusCode};
use common::{
    admin_cookie, cleanup_phone, customer_cookie, insert_product, send, setup, test_phone,
};
use serde_json::json;
use tower::ServiceExt;

fn order_body(product_id: &str, qty: i32, expected_total: Option<f64>) -> serde_json::Value {
    let mut body = json!({
        "items": [{ "product_id": product_id, "qty": qty }],
        "name": "عميل اختبار",
        "phone": "",
        "city": "دمشق",
        "address": "شارع الاختبار",
    });
    if let Some(total) = expected_total {
        body["expected_total"] = json!(total);
    }
    body
}

#[tokio::test]
async fn order_creation_requires_a_customer_session() {
    let app = setup().await;
    let product = insert_product(&app, "available", 20.0).await;
    let (status, body, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(order_body(&product.to_string(), 1, None)),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    assert_eq!(body["code"], "unauthorized");
}

#[tokio::test]
async fn server_computes_total_and_rejects_mismatch() {
    let app = setup().await;
    let phone = test_phone();
    let cookie = customer_cookie(&app, &phone).await;
    let product = insert_product(&app, "available", 20.0).await;

    // Wrong expected total returns 409.
    let mut body = order_body(&product.to_string(), 2, Some(1.0));
    body["phone"] = json!(phone);
    let (status, error, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::CONFLICT);
    assert_eq!(error["code"], "total_mismatch");

    // Matching total is accepted and the server writes its own total.
    let mut body = order_body(&product.to_string(), 2, Some(40.0));
    body["phone"] = json!(phone);
    let (status, order, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(order["totalUsd"], 40.0);
    assert_eq!(order["status"], "new");
    assert_eq!(order["paymentCurrency"], "USD");
    assert_eq!(order["paymentRate"], 1.0);
    assert!(order["no"].as_str().unwrap().starts_with("FK-"));
    let invoice_id = order["id"].as_str().unwrap();
    let (status, invoice, _) = send(
        &app,
        Method::GET,
        &format!("/api/v1/invoices/{invoice_id}"),
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(invoice["no"], order["no"]);
    assert_eq!(invoice["customerName"], "عميل اختبار");
    assert!(order["invoicePdfToken"].as_str().unwrap().len() >= 32);
    assert_eq!(order["invoicePdfReady"], false);

    cleanup_phone(&app, &phone).await;
    let _ = sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(product)
        .execute(&app.pool)
        .await;
}

#[tokio::test]
async fn invoice_pdf_is_stored_and_served_by_token() {
    let app = setup().await;
    let phone = test_phone();
    let cookie = customer_cookie(&app, &phone).await;
    let product = insert_product(&app, "available", 12.0).await;

    let mut body = order_body(&product.to_string(), 1, Some(12.0));
    body["phone"] = json!(phone);
    let (status, order, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let token = order["invoicePdfToken"].as_str().unwrap().to_string();
    let order_no = order["no"].as_str().unwrap().to_string();

    let pdf = {
        use base64::Engine as _;
        base64::engine::general_purpose::STANDARD
            .encode(b"%PDF-1.1\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n")
    };
    let (status, _, _) = send(
        &app,
        Method::POST,
        &format!("/api/v1/orders/{order_no}/invoice-pdf"),
        Some(json!({ "pdf_base64": pdf })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let (status, stored, _) = send(
        &app,
        Method::POST,
        &format!("/api/v1/orders/{order_no}/invoice-pdf"),
        Some(json!({ "pdf_base64": pdf })),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(stored["invoicePdfReady"], true);
    assert_eq!(stored["invoicePdfToken"], token);

    let response = app
        .router
        .clone()
        .oneshot(
            axum::http::Request::builder()
                .method(Method::GET)
                .uri(format!("/media/invoices/{token}.pdf"))
                .body(axum::body::Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let bytes = http_body_util::BodyExt::collect(response.into_body())
        .await
        .unwrap()
        .to_bytes();
    assert!(bytes.starts_with(b"%PDF"));

    cleanup_phone(&app, &phone).await;
    let _ = sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(product)
        .execute(&app.pool)
        .await;
}

#[tokio::test]
async fn sold_out_product_is_refused() {
    let app = setup().await;
    let phone = test_phone();
    let cookie = customer_cookie(&app, &phone).await;
    let product = insert_product(&app, "sold_out", 15.0).await;

    let mut body = order_body(&product.to_string(), 1, None);
    body["phone"] = json!(phone);
    let (status, error, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(error["code"], "validation_error");

    cleanup_phone(&app, &phone).await;
    let _ = sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(product)
        .execute(&app.pool)
        .await;
}

#[tokio::test]
async fn customer_cancels_new_order_once() {
    let app = setup().await;
    let phone = test_phone();
    let cookie = customer_cookie(&app, &phone).await;
    let product = insert_product(&app, "available", 10.0).await;
    let mut body = order_body(&product.to_string(), 1, None);
    body["phone"] = json!(phone);
    let (status, order, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let no = order["no"].as_str().unwrap().to_string();

    let (status, cancelled, _) = send(
        &app,
        Method::POST,
        &format!("/api/v1/orders/{no}/cancel"),
        None,
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(cancelled["status"], "cancelled");

    // A final order cannot be cancelled again.
    let (status, error, _) = send(
        &app,
        Method::POST,
        &format!("/api/v1/orders/{no}/cancel"),
        None,
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::CONFLICT);
    assert_eq!(error["code"], "invalid_transition");

    cleanup_phone(&app, &phone).await;
    let _ = sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(product)
        .execute(&app.pool)
        .await;
}

#[tokio::test]
async fn customer_cannot_read_or_cancel_another_customers_order() {
    let app = setup().await;
    let phone_a = test_phone();
    let phone_b = test_phone();
    let cookie_a = customer_cookie(&app, &phone_a).await;
    let cookie_b = customer_cookie(&app, &phone_b).await;
    let product = insert_product(&app, "available", 12.0).await;

    let mut body = order_body(&product.to_string(), 1, None);
    body["phone"] = json!(phone_a);
    let (status, order, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&cookie_a),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let no = order["no"].as_str().unwrap().to_string();

    let (status, _, _) = send(
        &app,
        Method::GET,
        &format!("/api/v1/orders/{no}"),
        None,
        Some(&cookie_b),
    )
    .await;
    assert_eq!(status, StatusCode::NOT_FOUND);

    let (status, _, _) = send(
        &app,
        Method::POST,
        &format!("/api/v1/orders/{no}/cancel"),
        None,
        Some(&cookie_b),
    )
    .await;
    assert_eq!(status, StatusCode::NOT_FOUND);

    cleanup_phone(&app, &phone_a).await;
    cleanup_phone(&app, &phone_b).await;
    let _ = sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(product)
        .execute(&app.pool)
        .await;
}

#[tokio::test]
async fn admin_moves_order_through_the_state_machine() {
    let app = setup().await;
    let admin = admin_cookie(&app).await;
    let phone = test_phone();
    let customer = customer_cookie(&app, &phone).await;
    let product = insert_product(&app, "available", 30.0).await;

    let mut body = order_body(&product.to_string(), 1, None);
    body["phone"] = json!(phone);
    let (status, order, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&customer),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let no = order["no"].as_str().unwrap().to_string();

    let uri = format!("/api/v1/admin/orders/{no}/status");
    let (status, confirmed, _) = send(
        &app,
        Method::POST,
        &uri,
        Some(json!({"status":"confirmed"})),
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(confirmed["status"], "confirmed");

    let pay_uri = format!("/api/v1/admin/orders/{no}/payment");
    let (status, _, _) = send(
        &app,
        Method::POST,
        &pay_uri,
        Some(json!({"paymentStatus":"paid"})),
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::OK);

    let (status, completed, _) = send(
        &app,
        Method::POST,
        &uri,
        Some(json!({"status":"completed"})),
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(completed["status"], "completed");

    // Completed orders are final.
    let (status, error, _) = send(
        &app,
        Method::POST,
        &uri,
        Some(json!({"status":"cancelled"})),
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::CONFLICT);
    assert_eq!(error["code"], "invalid_transition");

    // Customers cannot change status. Admin routes ignore the store cookie.
    let (status, _, _) = send(
        &app,
        Method::POST,
        &uri,
        Some(json!({"status":"confirmed"})),
        Some(&customer),
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    cleanup_phone(&app, &phone).await;
    let _ = sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(product)
        .execute(&app.pool)
        .await;
}

#[tokio::test]
async fn order_keeps_the_checkout_currency() {
    let app = setup().await;
    let phone = test_phone();
    let cookie = customer_cookie(&app, &phone).await;
    let product = insert_product(&app, "available", 12.0).await;
    sqlx::query(
        "UPDATE store_exchange_rate SET usd_to_syp = COALESCE(usd_to_syp, 147) WHERE id = TRUE",
    )
    .execute(&app.pool)
    .await
    .unwrap();

    let mut body = order_body(&product.to_string(), 1, Some(12.0));
    body["phone"] = json!(phone);
    body["payment_currency"] = json!("SYP");
    let (status, order, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&cookie),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(order["paymentCurrency"], "SYP");
    assert!(order["paymentRate"].as_f64().unwrap() > 0.0);

    cleanup_phone(&app, &phone).await;
    let _ = sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(product)
        .execute(&app.pool)
        .await;
}

#[tokio::test]
async fn admin_cannot_complete_an_unpaid_order() {
    let app = setup().await;
    let admin = admin_cookie(&app).await;
    let phone = test_phone();
    let customer = customer_cookie(&app, &phone).await;
    let product = insert_product(&app, "available", 18.0).await;

    let mut body = order_body(&product.to_string(), 1, None);
    body["phone"] = json!(phone);
    let (status, order, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&customer),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let no = order["no"].as_str().unwrap().to_string();

    let status_uri = format!("/api/v1/admin/orders/{no}/status");
    let (status, _, _) = send(
        &app,
        Method::POST,
        &status_uri,
        Some(json!({"status":"confirmed"})),
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::OK);

    let (status, error, _) = send(
        &app,
        Method::POST,
        &status_uri,
        Some(json!({"status":"completed"})),
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::CONFLICT);
    assert_eq!(error["code"], "invalid_transition");

    cleanup_phone(&app, &phone).await;
    let _ = sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(product)
        .execute(&app.pool)
        .await;
}

#[tokio::test]
async fn admin_can_mark_an_order_paid_then_complete_it() {
    let app = setup().await;
    let admin = admin_cookie(&app).await;
    let phone = test_phone();
    let customer = customer_cookie(&app, &phone).await;
    let product = insert_product(&app, "available", 18.0).await;

    let mut body = order_body(&product.to_string(), 1, None);
    body["phone"] = json!(phone);
    let (status, order, _) = send(
        &app,
        Method::POST,
        "/api/v1/orders",
        Some(body),
        Some(&customer),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let no = order["no"].as_str().unwrap().to_string();
    assert_eq!(order["paymentStatus"], "unpaid");

    let payment_uri = format!("/api/v1/admin/orders/{no}/payment");
    let (status, paid, _) = send(
        &app,
        Method::POST,
        &payment_uri,
        Some(json!({"paymentStatus":"paid"})),
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(paid["paymentStatus"], "paid");

    let (status, _, _) = send(
        &app,
        Method::POST,
        &payment_uri,
        Some(json!({"paymentStatus":"paid"})),
        Some(&customer),
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    let status_uri = format!("/api/v1/admin/orders/{no}/status");
    let (status, _, _) = send(
        &app,
        Method::POST,
        &status_uri,
        Some(json!({"status":"confirmed"})),
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let (status, completed, _) = send(
        &app,
        Method::POST,
        &status_uri,
        Some(json!({"status":"completed"})),
        Some(&admin),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(completed["status"], "completed");
    assert_eq!(completed["paymentStatus"], "paid");

    cleanup_phone(&app, &phone).await;
    let _ = sqlx::query("DELETE FROM products WHERE id = $1")
        .bind(product)
        .execute(&app.pool)
        .await;
}
