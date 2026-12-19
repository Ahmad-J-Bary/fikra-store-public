#![allow(dead_code)]

use async_trait::async_trait;
use axum::Router;
use axum::body::Body;
use axum::http::{Method, Request, StatusCode};
use http_body_util::BodyExt;
use mvp_store_rust::application::ports::OtpProvider;
use mvp_store_rust::config::AppConfig;
use mvp_store_rust::infrastructure;
use mvp_store_rust::infrastructure::db::DbPool;
use mvp_store_rust::state::AppState;
use serde_json::{Value, json};
use std::sync::{Arc, Mutex};
use tower::ServiceExt;
use uuid::Uuid;

/// OTP provider that keeps the last code so tests can read it.
#[derive(Default)]
pub struct CapturingOtp {
    last: Mutex<Option<(String, String)>>,
}

impl CapturingOtp {
    pub fn code_for(&self, phone: &str) -> Option<String> {
        self.last
            .lock()
            .unwrap()
            .as_ref()
            .filter(|(to, _)| to == phone)
            .map(|(_, code)| code.clone())
    }
}

#[async_trait]
impl OtpProvider for CapturingOtp {
    async fn send(&self, phone: &str, code: &str) -> Result<(), String> {
        *self.last.lock().unwrap() = Some((phone.to_string(), code.to_string()));
        Ok(())
    }
}

pub struct TestApp {
    pub router: Router,
    pub pool: DbPool,
    pub otp: Arc<CapturingOtp>,
}

pub fn unique(prefix: &str) -> String {
    format!("{prefix}{}", &Uuid::new_v4().simple().to_string()[..10])
}

pub fn test_phone() -> String {
    let digits: String = Uuid::new_v4()
        .simple()
        .to_string()
        .chars()
        .filter(|c| c.is_ascii_digit())
        .take(8)
        .collect();
    format!("999{digits:0<8}")
}

/// Connect to PostgreSQL, apply migrations, and build the router with a capturing OTP provider.
pub async fn setup() -> TestApp {
    let _ = tracing_subscriber::fmt().with_test_writer().try_init();
    // The shell may carry an unrelated DATABASE_URL; .env wins, same as the server.
    let _ = dotenvy::dotenv_override();
    let config = AppConfig::from_env();
    let pool = sqlx::postgres::PgPoolOptions::new()
        .max_connections(2)
        .acquire_timeout(std::time::Duration::from_secs(10))
        .connect(&config.database_url)
        .await
        .expect("PostgreSQL must be running for integration tests");
    infrastructure::db::migrate(&pool)
        .await
        .expect("migrations must apply");
    let mut state = AppState::new(Some(pool.clone()), config);
    let otp = Arc::new(CapturingOtp::default());
    state.otp = otp.clone();
    let router = mvp_store_rust::adapters::http::router::router(state);
    TestApp { router, pool, otp }
}

pub async fn send(
    app: &TestApp,
    method: Method,
    uri: &str,
    body: Option<Value>,
    cookie: Option<&str>,
) -> (StatusCode, Value, Option<String>) {
    let mut builder = Request::builder().method(method).uri(uri);
    if let Some(cookie) = cookie {
        builder = builder.header("cookie", cookie);
    }
    let request = match body {
        Some(value) => builder
            .header("content-type", "application/json")
            .body(Body::from(value.to_string()))
            .unwrap(),
        None => builder.body(Body::empty()).unwrap(),
    };
    let response = app.router.clone().oneshot(request).await.unwrap();
    let status = response.status();
    let set_cookie = response
        .headers()
        .get("set-cookie")
        .and_then(|value| value.to_str().ok())
        .map(|value| value.split(';').next().unwrap_or(value).to_string());
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    let value = serde_json::from_slice(&bytes).unwrap_or(Value::Null);
    (status, value, set_cookie)
}

/// Sign in a new admin account and return its session cookie.
pub async fn admin_cookie(app: &TestApp) -> String {
    let email = format!("{}@example.test", unique("admin"));
    let hash = infrastructure::security::hash_secret("admin12345").unwrap();
    sqlx::query(
        "INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES ($1,$2,$3,'Test Admin','','admin')",
    )
    .bind(Uuid::new_v4())
    .bind(&email)
    .bind(hash)
    .execute(&app.pool)
    .await
    .unwrap();
    let (status, _, cookie) = send(
        app,
        Method::POST,
        "/api/v1/auth/login",
        Some(json!({ "email": email, "password": "admin12345" })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "admin login must succeed");
    cookie.expect("login sets a session cookie")
}

/// Open a customer session for a phone number through the real OTP endpoints.
pub async fn customer_cookie(app: &TestApp, phone: &str) -> String {
    let (status, _, _) = send(
        app,
        Method::POST,
        "/api/v1/auth/otp/request",
        Some(json!({ "phone": phone })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "OTP request must succeed");
    let code = app
        .otp
        .code_for(phone)
        .expect("OTP provider received a code");
    let (status, body, cookie) = send(
        app,
        Method::POST,
        "/api/v1/auth/otp/verify",
        Some(json!({ "phone": phone, "code": code })),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "OTP verify must succeed: {body}");
    cookie.expect("verify sets a session cookie")
}

/// Insert an active product for order tests and return its id.
pub async fn insert_product(app: &TestApp, availability: &str, price: f64) -> Uuid {
    let id = Uuid::new_v4();
    let slug = unique("test-product-");
    sqlx::query(
        "INSERT INTO products (id, slug, name_ar, name_en, category_slug, price_usd, availability, status, visible_to_retail, visible_to_half, visible_to_wholesale, stock)
         VALUES ($1,$2,'منتج اختبار','Test product','',$3,$4,'active',TRUE,TRUE,TRUE,10)",
    )
    .bind(id)
    .bind(&slug)
    .bind(price)
    .bind(availability)
    .execute(&app.pool)
    .await
    .unwrap();
    id
}

pub async fn cleanup_phone(app: &TestApp, phone: &str) {
    let _ = sqlx::query("DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE customer_phone = $1)")
        .bind(phone)
        .execute(&app.pool)
        .await;
    let _ = sqlx::query("DELETE FROM orders WHERE customer_phone = $1")
        .bind(phone)
        .execute(&app.pool)
        .await;
    let _ = sqlx::query("DELETE FROM otp_challenges WHERE phone = $1")
        .bind(phone)
        .execute(&app.pool)
        .await;
    let _ = sqlx::query("DELETE FROM customer_tiers WHERE phone = $1")
        .bind(phone)
        .execute(&app.pool)
        .await;
    let digits: String = phone.chars().filter(char::is_ascii_digit).collect();
    let _ = sqlx::query(
        "DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE phone = $1)",
    )
    .bind(&digits)
    .execute(&app.pool)
    .await;
    let _ = sqlx::query("DELETE FROM users WHERE phone = $1")
        .bind(&digits)
        .execute(&app.pool)
        .await;
}
