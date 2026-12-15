use axum::http::StatusCode;
use axum::response::IntoResponse;
use serde::Serialize;

#[derive(thiserror::Error, Debug)]
pub enum AppError {
    #[error("{0}")]
    Validation(String),
    #[error("{0}")]
    Unauthorized(String),
    #[error("{0}")]
    Forbidden(String),
    #[error("{0}")]
    NotFound(String),
    /// The item left the catalog or is hidden from this customer type.
    /// The store clears the cart and says nothing to the customer.
    #[error("{0}")]
    Unavailable(String),
    /// A discount code that the order may not use.
    #[error("{0}")]
    Coupon(String),
    #[error("{0}")]
    ServiceUnavailable(String),
    #[error("{0}")]
    Internal(String),
}

impl From<sqlx::Error> for AppError {
    fn from(err: sqlx::Error) -> Self {
        tracing::error!("database error: {err}");
        AppError::Internal("Database error".to_string())
    }
}

impl From<serde_json::Error> for AppError {
    fn from(err: serde_json::Error) -> Self {
        AppError::Internal(err.to_string())
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> axum::response::Response {
        let status = self.status_code();
        let code = self.code().map(str::to_string);
        let body = axum::Json(ErrorResponse {
            success: false,
            error: self.to_string(),
            code,
        });
        (status, body).into_response()
    }
}

impl AppError {
    pub fn status_code(&self) -> StatusCode {
        match self {
            AppError::Validation(_) => StatusCode::BAD_REQUEST,
            AppError::Unauthorized(_) => StatusCode::UNAUTHORIZED,
            AppError::Forbidden(_) => StatusCode::FORBIDDEN,
            AppError::NotFound(_) => StatusCode::NOT_FOUND,
            AppError::Unavailable(_) => StatusCode::CONFLICT,
            AppError::Coupon(_) => StatusCode::BAD_REQUEST,
            AppError::ServiceUnavailable(_) => StatusCode::SERVICE_UNAVAILABLE,
            AppError::Internal(_) => StatusCode::INTERNAL_SERVER_ERROR,
        }
    }

    /// A machine readable reason, for cases the store must handle without a message.
    pub fn code(&self) -> Option<&'static str> {
        match self {
            AppError::Unavailable(_) => Some("item_unavailable"),
            AppError::Coupon(_) => Some("invalid_coupon"),
            _ => None,
        }
    }

    pub fn unavailable(msg: &str) -> Self {
        AppError::Unavailable(msg.to_string())
    }

    pub fn coupon(msg: &str) -> Self {
        AppError::Coupon(msg.to_string())
    }

    pub fn validation_error(msg: &str) -> Self {
        AppError::Validation(msg.to_string())
    }

    pub fn not_found(msg: &str) -> Self {
        AppError::NotFound(msg.to_string())
    }

    pub fn service_unavailable(msg: &str) -> Self {
        AppError::ServiceUnavailable(msg.to_string())
    }
}

#[derive(Serialize)]
pub struct ErrorResponse {
    pub success: bool,
    pub error: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub code: Option<String>,
}
