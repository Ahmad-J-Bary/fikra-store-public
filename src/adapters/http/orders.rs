//! Order routes. Every handler is thin: it checks the session and calls a use case.

use crate::adapters::http::auth::{current_user, CustomerSession};
use crate::application::orders as order_use_cases;
use crate::application::orders::{
    CreateOrderRequest, StatusRequest, WhatsAppPdfRequest, WhatsAppPdfResult,
};
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::orders::OrderDto;
use crate::state::AppState;
use axum::extract::{DefaultBodyLimit, Path, State};
use axum::http::HeaderMap;
use axum::routing::{get, post};
use axum::{Json, Router};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_my_orders).post(create_order))
        .route("/:no", get(get_my_order))
        .route("/:no/cancel", post(cancel_order))
        .route("/:no/whatsapp", post(send_whatsapp_pdf))
        // The order PDF travels as base64 inside the JSON body.
        .layer(DefaultBodyLimit::max(16 * 1024 * 1024))
}

pub fn admin_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_all_orders))
        .route("/:no/status", post(update_status))
}

async fn list_my_orders(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<OrderDto>>, AppError> {
    let user = current_user(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(db::orders::load_orders(pool, Some(user.id)).await?))
}

async fn get_my_order(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(no): Path<String>,
) -> Result<Json<OrderDto>, AppError> {
    let user = current_user(&state, &headers).await?;
    let pool = state.db()?;
    let orders = db::orders::load_orders(pool, Some(user.id)).await?;
    orders
        .into_iter()
        .find(|o| o.no == no)
        .map(Json)
        .ok_or_else(|| AppError::not_found("Order not found"))
}

/// Checkout creates an order only after phone OTP opened a customer session.
async fn create_order(
    State(state): State<AppState>,
    CustomerSession(user): CustomerSession,
    Json(body): Json<CreateOrderRequest>,
) -> Result<Json<OrderDto>, AppError> {
    Ok(Json(order_use_cases::create_order(&state, Some(user), body).await?))
}

/// The customer cancels their own order while it is new.
async fn cancel_order(
    State(state): State<AppState>,
    CustomerSession(user): CustomerSession,
    Path(no): Path<String>,
) -> Result<Json<OrderDto>, AppError> {
    Ok(Json(order_use_cases::cancel_order(&state, &user, &no).await?))
}

async fn list_all_orders(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<OrderDto>>, AppError> {
    crate::adapters::http::auth::current_admin(&state, &headers).await?;
    let pool = state.db()?;
    Ok(Json(db::orders::load_orders(pool, None).await?))
}

async fn update_status(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(no): Path<String>,
    Json(body): Json<StatusRequest>,
) -> Result<Json<OrderDto>, AppError> {
    let admin = crate::adapters::http::auth::current_admin(&state, &headers).await?;
    let order = order_use_cases::update_order_status(&state, &admin.email, &no, &body.status).await?;
    Ok(Json(order))
}

async fn send_whatsapp_pdf(
    State(state): State<AppState>,
    Path(no): Path<String>,
    Json(body): Json<WhatsAppPdfRequest>,
) -> Result<Json<WhatsAppPdfResult>, AppError> {
    Ok(Json(order_use_cases::send_order_pdf(&state, &no, body).await?))
}
