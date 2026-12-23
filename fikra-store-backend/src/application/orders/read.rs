//! Read orders for a customer or for the admin.

use crate::application::records::OrderDto;
use crate::errors::AppError;
use crate::state::AppState;
use uuid::Uuid;

pub async fn list_orders(
    state: &AppState,
    user_id: Option<Uuid>,
    limit: i64,
    offset: i64,
) -> Result<Vec<OrderDto>, AppError> {
    state.store.load_orders(user_id, limit, offset).await
}

pub async fn get_customer_order(
    state: &AppState,
    user_id: Uuid,
    no: &str,
) -> Result<OrderDto, AppError> {
    let order = state
        .store
        .load_order(no)
        .await?
        .ok_or_else(|| AppError::not_found("Order not found"))?;
    if order.customer_id.as_deref() != Some(&user_id.to_string()) {
        return Err(AppError::not_found("Order not found"));
    }
    Ok(order)
}

/// Anyone who has the order id can open the invoice. The id is a UUID, so it is not guessable.
pub async fn get_public_invoice(state: &AppState, id: Uuid) -> Result<OrderDto, AppError> {
    state
        .store
        .load_order_by_id(id)
        .await?
        .ok_or_else(|| AppError::not_found("Invoice not found"))
}
