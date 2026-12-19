//! Read orders for a customer or for the admin.

use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::orders::OrderDto;
use crate::state::AppState;
use uuid::Uuid;

pub async fn list_orders(
    state: &AppState,
    user_id: Option<Uuid>,
) -> Result<Vec<OrderDto>, AppError> {
    Ok(db::orders::load_orders(state.db()?, user_id).await?)
}

pub async fn get_customer_order(
    state: &AppState,
    user_id: Uuid,
    no: &str,
) -> Result<OrderDto, AppError> {
    let order = db::orders::load_order(state.db()?, no)
        .await?
        .ok_or_else(|| AppError::not_found("Order not found"))?;
    if order.customer_id.as_deref() != Some(&user_id.to_string()) {
        return Err(AppError::not_found("Order not found"));
    }
    Ok(order)
}

/// Anyone who has the order id can open the invoice. The id is a UUID, so it is not guessable.
pub async fn get_public_invoice(state: &AppState, id: Uuid) -> Result<OrderDto, AppError> {
    db::orders::load_order_by_id(state.db()?, id)
        .await?
        .ok_or_else(|| AppError::not_found("Invoice not found"))
}
