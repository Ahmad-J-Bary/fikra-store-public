//! HTTP error rendering. Keeps the existing JSON fields and adds bilingual messages.
pub use crate::errors::{AppError, ErrorResponse};

use axum::http::StatusCode;
use axum::response::IntoResponse;

impl AppError {
    pub fn status_code(&self) -> StatusCode {
        StatusCode::from_u16(self.status_code_u16()).unwrap_or(StatusCode::INTERNAL_SERVER_ERROR)
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> axum::response::Response {
        let status = self.status_code();
        (status, axum::Json(self.envelope())).into_response()
    }
}
