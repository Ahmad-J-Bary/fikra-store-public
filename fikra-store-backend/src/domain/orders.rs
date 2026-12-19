use crate::domain::error::DomainError;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum OrderStatus {
    New,
    Confirmed,
    Completed,
    Cancelled,
}

impl OrderStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            OrderStatus::New => "new",
            OrderStatus::Confirmed => "confirmed",
            OrderStatus::Completed => "completed",
            OrderStatus::Cancelled => "cancelled",
        }
    }

    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_lowercase().as_str() {
            "new" => Some(OrderStatus::New),
            "confirmed" => Some(OrderStatus::Confirmed),
            "completed" => Some(OrderStatus::Completed),
            "cancelled" => Some(OrderStatus::Cancelled),
            _ => None,
        }
    }

    /// Final states accept no more transitions.
    pub fn is_final(&self) -> bool {
        matches!(self, OrderStatus::Completed | OrderStatus::Cancelled)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Role {
    Customer,
    Admin,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OrderAction {
    Confirm,
    Complete,
    Cancel,
}

impl OrderAction {
    pub fn target(&self) -> OrderStatus {
        match self {
            OrderAction::Confirm => OrderStatus::Confirmed,
            OrderAction::Complete => OrderStatus::Completed,
            OrderAction::Cancel => OrderStatus::Cancelled,
        }
    }
}

/// The order state machine. A customer cancels only a new order.
/// An admin confirms a new order, completes a new or confirmed order, and cancels a new or confirmed order.
pub struct OrderStateMachine;

impl OrderStateMachine {
    pub fn next(
        from: OrderStatus,
        action: OrderAction,
        by: Role,
    ) -> Result<OrderStatus, DomainError> {
        next(from, action, by)
    }
}

pub fn next(from: OrderStatus, action: OrderAction, by: Role) -> Result<OrderStatus, DomainError> {
    let target = action.target();
    let allowed = matches!(
        (from, action, by),
        (OrderStatus::New, OrderAction::Confirm, Role::Admin)
            | (OrderStatus::New, OrderAction::Complete, Role::Admin)
            | (OrderStatus::Confirmed, OrderAction::Complete, Role::Admin)
            | (OrderStatus::New, OrderAction::Cancel, Role::Customer)
            | (OrderStatus::New, OrderAction::Cancel, Role::Admin)
            | (OrderStatus::Confirmed, OrderAction::Cancel, Role::Admin)
    );
    if allowed {
        Ok(target)
    } else {
        Err(DomainError::InvalidTransition {
            from: from.as_str().to_string(),
            to: target.as_str().to_string(),
        })
    }
}

/// Turn a status the admin picked into the action that reaches it.
pub fn action_for(target: OrderStatus) -> Option<OrderAction> {
    match target {
        OrderStatus::Confirmed => Some(OrderAction::Confirm),
        OrderStatus::Completed => Some(OrderAction::Complete),
        OrderStatus::Cancelled => Some(OrderAction::Cancel),
        OrderStatus::New => None,
    }
}

/// Order numbers start at FK-102401 so the first order is FK-102401.
pub fn order_number(sequence: i64) -> String {
    format!("FK-{}", 102401 + sequence.max(0))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn admin_confirms_new_order() {
        assert_eq!(
            next(OrderStatus::New, OrderAction::Confirm, Role::Admin),
            Ok(OrderStatus::Confirmed)
        );
    }

    #[test]
    fn admin_completes_new_or_confirmed_order() {
        assert_eq!(
            next(OrderStatus::New, OrderAction::Complete, Role::Admin),
            Ok(OrderStatus::Completed)
        );
        assert_eq!(
            next(OrderStatus::Confirmed, OrderAction::Complete, Role::Admin),
            Ok(OrderStatus::Completed)
        );
    }

    #[test]
    fn admin_cancels_new_or_confirmed_order() {
        assert_eq!(
            next(OrderStatus::New, OrderAction::Cancel, Role::Admin),
            Ok(OrderStatus::Cancelled)
        );
        assert_eq!(
            next(OrderStatus::Confirmed, OrderAction::Cancel, Role::Admin),
            Ok(OrderStatus::Cancelled)
        );
    }

    #[test]
    fn customer_cancels_only_new_order() {
        assert_eq!(
            next(OrderStatus::New, OrderAction::Cancel, Role::Customer),
            Ok(OrderStatus::Cancelled)
        );
        for status in [
            OrderStatus::Confirmed,
            OrderStatus::Completed,
            OrderStatus::Cancelled,
        ] {
            let err = next(status, OrderAction::Cancel, Role::Customer).unwrap_err();
            assert_eq!(err.code(), "invalid_transition");
        }
    }

    #[test]
    fn customer_cannot_confirm_or_complete() {
        assert!(next(OrderStatus::New, OrderAction::Confirm, Role::Customer).is_err());
        assert!(next(OrderStatus::New, OrderAction::Complete, Role::Customer).is_err());
        assert!(
            next(
                OrderStatus::Confirmed,
                OrderAction::Complete,
                Role::Customer
            )
            .is_err()
        );
    }

    #[test]
    fn final_states_reject_admin_actions() {
        for status in [OrderStatus::Completed, OrderStatus::Cancelled] {
            assert!(status.is_final());
            for action in [
                OrderAction::Confirm,
                OrderAction::Complete,
                OrderAction::Cancel,
            ] {
                assert!(next(status, action, Role::Admin).is_err());
            }
        }
    }

    #[test]
    fn completed_order_cannot_return_to_confirmed() {
        assert!(next(OrderStatus::Completed, OrderAction::Confirm, Role::Admin).is_err());
        assert!(next(OrderStatus::Confirmed, OrderAction::Confirm, Role::Admin).is_err());
    }

    #[test]
    fn parses_statuses() {
        assert_eq!(OrderStatus::parse("new"), Some(OrderStatus::New));
        assert_eq!(
            OrderStatus::parse("CANCELLED"),
            Some(OrderStatus::Cancelled)
        );
        assert_eq!(OrderStatus::parse("shipped"), None);
    }

    #[test]
    fn formats_order_numbers() {
        assert_eq!(order_number(0), "FK-102401");
        assert_eq!(order_number(5), "FK-102406");
    }
}
