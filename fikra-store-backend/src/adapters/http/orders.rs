//! Order routes. Every handler is thin: it checks the session and calls a use case.

use crate::adapters::http::auth::{ShopperSession, current_admin, current_user};
use crate::adapters::http::{PageQuery, normalize_page};
use crate::application::orders as order_use_cases;
use crate::application::orders::{
    CreateOrderRequest, PaymentRequest, StatusRequest, WhatsAppPdfRequest, WhatsAppPdfResult,
};
use crate::application::records::OrderDto;
use crate::errors::AppError;
use crate::state::AppState;
use axum::extract::{DefaultBodyLimit, Path, Query, State};
use axum::http::HeaderMap;
use axum::routing::{get, post};
use axum::{Json, Router};
use uuid::Uuid;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_my_orders).post(create_order))
        .route("/:no", get(get_my_order))
        .route("/:no/cancel", post(cancel_order))
        .route("/:no/whatsapp", post(send_whatsapp_pdf))
        .route("/:no/invoice-pdf", post(store_invoice_pdf))
        // The order PDF travels as base64 inside the JSON body.
        .layer(DefaultBodyLimit::max(16 * 1024 * 1024))
}

pub fn invoice_router() -> Router<AppState> {
    Router::new().route("/:id", get(get_public_invoice))
}

async fn get_public_invoice(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<OrderDto>, AppError> {
    let id = Uuid::parse_str(&id).map_err(|_| AppError::not_found("Invoice not found"))?;
    Ok(Json(order_use_cases::get_public_invoice(&state, id).await?))
}

pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_all_orders))
        .route("/:no/status", post(update_status))
        .route("/:no/payment", post(update_payment))
}

async fn list_my_orders(
    State(state): State<AppState>,
    ShopperSession(user): ShopperSession,
    Query(page): Query<PageQuery>,
) -> Result<Json<Vec<OrderDto>>, AppError> {
    let (limit, offset) = normalize_page(page.limit, page.offset);
    Ok(Json(
        order_use_cases::list_orders(&state, Some(user.id), limit, offset).await?,
    ))
}

async fn get_my_order(
    State(state): State<AppState>,
    ShopperSession(user): ShopperSession,
    Path(no): Path<String>,
) -> Result<Json<OrderDto>, AppError> {
    Ok(Json(
        order_use_cases::get_customer_order(&state, user.id, &no).await?,
    ))
}

/// Checkout creates an order for a signed-in customer or an active marketer.
async fn create_order(
    State(state): State<AppState>,
    ShopperSession(user): ShopperSession,
    headers: HeaderMap,
    Json(body): Json<CreateOrderRequest>,
) -> Result<Json<OrderDto>, AppError> {
    let idempotency_key = headers
        .get("idempotency-key")
        .and_then(|value| value.to_str().ok());
    Ok(Json(
        order_use_cases::create_order(&state, Some(user), body, idempotency_key).await?,
    ))
}

/// The customer cancels their own order while it is new.
async fn cancel_order(
    State(state): State<AppState>,
    ShopperSession(user): ShopperSession,
    Path(no): Path<String>,
) -> Result<Json<OrderDto>, AppError> {
    Ok(Json(
        order_use_cases::cancel_order(&state, &user, &no).await?,
    ))
}

async fn list_all_orders(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(page): Query<PageQuery>,
) -> Result<Json<Vec<OrderDto>>, AppError> {
    current_admin(&state, &headers).await?;
    let (limit, offset) = normalize_page(page.limit, page.offset);
    Ok(Json(
        order_use_cases::list_orders(&state, None, limit, offset).await?,
    ))
}

async fn update_status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(no): Path<String>,
    Json(body): Json<StatusRequest>,
) -> Result<Json<OrderDto>, AppError> {
    current_admin(&state, &headers).await?;
    let order = order_use_cases::update_order_status(&state, &no, &body.status).await?;
    Ok(Json(order))
}

async fn update_payment(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(no): Path<String>,
    Json(body): Json<PaymentRequest>,
) -> Result<Json<OrderDto>, AppError> {
    current_admin(&state, &headers).await?;
    let order = order_use_cases::update_order_payment(&state, &no, &body.payment_status).await?;
    Ok(Json(order))
}

async fn store_invoice_pdf(
    State(state): State<AppState>,
    ShopperSession(user): ShopperSession,
    Path(no): Path<String>,
    Json(body): Json<WhatsAppPdfRequest>,
) -> Result<Json<OrderDto>, AppError> {
    Ok(Json(
        order_use_cases::store_invoice_pdf(&state, &user, &no, &body.pdf_base64).await?,
    ))
}

async fn send_whatsapp_pdf(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(no): Path<String>,
    Json(body): Json<WhatsAppPdfRequest>,
) -> Result<Json<WhatsAppPdfResult>, AppError> {
    let user = current_user(&state, &headers).await?;
    Ok(Json(
        order_use_cases::send_order_pdf(&state, &user, &no, body).await?,
    ))
}
