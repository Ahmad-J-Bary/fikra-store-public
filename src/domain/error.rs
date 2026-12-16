use thiserror::Error;

/// Closed error type for domain rules. Every case has a stable code and a message.
#[derive(Debug, Clone, Error, PartialEq, Eq)]
pub enum DomainError {
    #[error("{0}")]
    Validation(String),
    #[error("{0}")]
    Unauthorized(String),
    #[error("{0}")]
    Forbidden(String),
    #[error("{0}")]
    NotFound(String),
    #[error("{0}")]
    Unavailable(String),
    #[error("{0}")]
    Coupon(String),
    #[error("لا يمكن نقل الطلب من حالة {from} إلى حالة {to}")]
    InvalidTransition { from: String, to: String },
}

impl DomainError {
    pub fn code(&self) -> &'static str {
        match self {
            DomainError::Validation(_) => "validation_error",
            DomainError::Unauthorized(_) => "unauthorized",
            DomainError::Forbidden(_) => "forbidden",
            DomainError::NotFound(_) => "not_found",
            DomainError::Unavailable(_) => "item_unavailable",
            DomainError::Coupon(_) => "invalid_coupon",
            DomainError::InvalidTransition { .. } => "invalid_transition",
        }
    }
}
