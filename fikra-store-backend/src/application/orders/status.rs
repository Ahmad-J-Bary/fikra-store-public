//! Order status changes for the admin and for the customer who placed the order.

use crate::domain::orders::{self as order_rules, OrderStatus};
use crate::errors::AppError;
use crate::infrastructure::db;
use crate::infrastructure::db::identity::UserRow;
use crate::infrastructure::db::orders::OrderDto;
use crate::state::AppState;

/// Move an order to a new status through the domain state machine.
pub async fn update_order_status(
    state: &AppState,
    admin_email: &str,
    no: &str,
    raw_status: &str,
) -> Result<OrderDto, AppError> {
    let target = OrderStatus::parse(raw_status)
        .ok_or_else(|| AppError::validation_error("Unknown order status"))?;
    let pool = state.db()?;
    let current = db::orders::load_order(pool, no)
        .await?
        .ok_or_else(|| AppError::not_found("Order not found"))?;
    let from = OrderStatus::parse(&current.status)
        .ok_or_else(|| AppError::validation_error("Unknown order status"))?;

    let action = order_rules::action_for(target).ok_or_else(|| {
        AppError::conflict(&format!(
            "لا يمكن نقل الطلب من حالة {} إلى حالة {}",
            from.as_str(),
            target.as_str()
        ))
    })?;
    let new_status = order_rules::next(from, action, order_rules::Role::Admin)?;
    if db::orders::set_order_status(pool, no, from.as_str(), new_status.as_str()).await? == 0 {
        return Err(AppError::conflict(
            "Order status changed, refresh and try again",
        ));
    }

    let mut conn = pool.acquire().await?;
    db::notifications::log(
        &mut conn,
        admin_email,
        "order",
        "غيّر حالة الطلب",
        "غيّر حالة الطلب",
        no,
        no,
    )
    .await?;
    drop(conn);

    db::orders::load_order(pool, no)
        .await?
        .ok_or_else(|| AppError::not_found("Order not found"))
}

/// A customer cancels their own order while it is still new.
pub async fn cancel_order(
    state: &AppState,
    user: &UserRow,
    no: &str,
) -> Result<OrderDto, AppError> {
    let pool = state.db()?;
    let order = db::orders::load_order(pool, no)
        .await?
        .ok_or_else(|| AppError::not_found("Order not found"))?;
    if order.customer_id.as_deref() != Some(&user.id.to_string()) {
        return Err(AppError::not_found("Order not found"));
    }
    let from = OrderStatus::parse(&order.status)
        .ok_or_else(|| AppError::validation_error("Unknown order status"))?;
    let new_status = order_rules::next(
        from,
        order_rules::OrderAction::Cancel,
        order_rules::Role::Customer,
    )?;
    if db::orders::set_order_status(pool, no, from.as_str(), new_status.as_str()).await? == 0 {
        return Err(AppError::conflict(
            "Order status changed, refresh and try again",
        ));
    }
    let mut conn = pool.acquire().await?;
    db::notifications::log(
        &mut conn,
        &user.email,
        "order",
        "ألغى طلبه",
        "ألغى طلبه",
        no,
        no,
    )
    .await?;
    drop(conn);
    db::orders::load_order(pool, no)
        .await?
        .ok_or_else(|| AppError::not_found("Order not found"))
}
