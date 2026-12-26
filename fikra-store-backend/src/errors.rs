use crate::domain::DomainError;
use serde::Serialize;
use std::collections::BTreeMap;

#[derive(thiserror::Error, Debug)]
pub enum AppError {
    #[error("{0}")]
    Validation(String),
    #[error("{message}")]
    ValidationFields {
        message: String,
        field_errors: BTreeMap<String, BTreeMap<String, Vec<String>>>,
    },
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
    /// The order state machine refused the move.
    #[error("{0}")]
    Conflict(String),
    /// The client sent a total that does not match the server total.
    #[error("{0}")]
    TotalMismatch(String),
    #[error("{0}")]
    ServiceUnavailable(String),
    #[error("{0}")]
    TooManyRequests(String),
    #[error("{0}")]
    Internal(String),
}

impl From<DomainError> for AppError {
    fn from(err: DomainError) -> Self {
        match err {
            DomainError::Validation(message) => AppError::Validation(message),
            DomainError::Unauthorized(message) => AppError::Unauthorized(message),
            DomainError::Forbidden(message) => AppError::Forbidden(message),
            DomainError::NotFound(message) => AppError::NotFound(message),
            DomainError::Unavailable(message) => AppError::Unavailable(message),
            DomainError::Coupon(message) => AppError::Coupon(message),
            DomainError::InvalidTransition { .. } => AppError::Conflict(err.to_string()),
        }
    }
}

impl From<serde_json::Error> for AppError {
    fn from(err: serde_json::Error) -> Self {
        AppError::Internal(err.to_string())
    }
}

impl AppError {
    pub fn status_code_u16(&self) -> u16 {
        match self {
            AppError::Validation(_) | AppError::ValidationFields { .. } => 400,
            AppError::Unauthorized(_) => 401,
            AppError::Forbidden(_) => 403,
            AppError::NotFound(_) => 404,
            AppError::Unavailable(_) => 409,
            AppError::Coupon(_) => 400,
            AppError::Conflict(_) => 409,
            AppError::TotalMismatch(_) => 409,
            AppError::ServiceUnavailable(_) => 503,
            AppError::TooManyRequests(_) => 429,
            AppError::Internal(_) => 500,
        }
    }

    /// A machine readable reason, for cases the store must handle without a message.
    pub fn code(&self) -> &'static str {
        match self {
            AppError::Validation(_) | AppError::ValidationFields { .. } => "validation_error",
            AppError::Unauthorized(_) => "unauthorized",
            AppError::Forbidden(_) => "forbidden",
            AppError::NotFound(_) => "not_found",
            AppError::Unavailable(_) => "item_unavailable",
            AppError::Coupon(msg) if msg == "Discount code is inactive" => "coupon_inactive",
            AppError::Coupon(msg) if msg == "Discount code has expired" => "coupon_expired",
            AppError::Coupon(msg) if msg == "Discount code is not active yet" => {
                "coupon_not_started"
            }
            AppError::Coupon(_) => "invalid_coupon",
            AppError::Conflict(_) => "invalid_transition",
            AppError::TotalMismatch(_) => "total_mismatch",
            AppError::ServiceUnavailable(_) => "service_unavailable",
            AppError::TooManyRequests(_) => "too_many_requests",
            AppError::Internal(_) => "internal_error",
        }
    }

    pub fn messages(&self) -> BTreeMap<String, String> {
        let en = self.to_string();
        let ar = arabic_for(self.code(), &en);
        let mut messages = BTreeMap::new();
        messages.insert("ar".to_string(), ar);
        messages.insert("en".to_string(), en);
        messages
    }

    pub fn envelope(&self) -> ErrorResponse {
        let field_errors = match self {
            AppError::ValidationFields { field_errors, .. } => field_errors.clone(),
            _ => BTreeMap::new(),
        };
        ErrorResponse {
            success: false,
            error: self.to_string(),
            code: Some(self.code().to_string()),
            messages: self.messages(),
            field_errors,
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

    pub fn validation_field(field: &str, en: &str, ar: &str) -> Self {
        let mut by_locale = BTreeMap::new();
        by_locale.insert("en".to_string(), vec![en.to_string()]);
        by_locale.insert("ar".to_string(), vec![ar.to_string()]);
        let mut field_errors = BTreeMap::new();
        field_errors.insert(field.to_string(), by_locale);
        AppError::ValidationFields {
            message: en.to_string(),
            field_errors,
        }
    }

    pub fn not_found(msg: &str) -> Self {
        AppError::NotFound(msg.to_string())
    }

    pub fn service_unavailable(msg: &str) -> Self {
        AppError::ServiceUnavailable(msg.to_string())
    }

    pub fn too_many_requests(msg: &str) -> Self {
        AppError::TooManyRequests(msg.to_string())
    }

    pub fn conflict(msg: &str) -> Self {
        AppError::Conflict(msg.to_string())
    }
}

fn arabic_for(code: &str, english: &str) -> String {
    match code {
        "validation_error" => "البيانات غير صالحة.".to_string(),
        "unauthorized" => "يلزم تسجيل الدخول.".to_string(),
        "forbidden" => "ليست لديك صلاحية لهذا الإجراء.".to_string(),
        "not_found" => "العنصر غير موجود.".to_string(),
        "item_unavailable" => "هذا المنتج غير متاح.".to_string(),
        "invalid_coupon" => "رمز الخصم غير صالح.".to_string(),
        "coupon_inactive" => "كود الخصم موقف حالياً.".to_string(),
        "coupon_expired" => "كود الخصم منتهٍ.".to_string(),
        "coupon_not_started" => "كود الخصم لم يبدأ بعد.".to_string(),
        "invalid_transition" => "لا يمكن تغيير حالة الطلب.".to_string(),
        "total_mismatch" => "تغيّر إجمالي الطلب. حدّث السلة.".to_string(),
        "service_unavailable" => "الخدمة غير متاحة الآن.".to_string(),
        "too_many_requests" => "محاولات كثيرة. حاول لاحقاً.".to_string(),
        "internal_error" => "حدث خطأ داخلي.".to_string(),
        _ => english.to_string(),
    }
}

/// Compatible error body. Current web clients still read `success`, `error`, and `code`.
/// New clients, including a future Tauri app, can map `code` and `messages`.
#[derive(Serialize)]
pub struct ErrorResponse {
    pub success: bool,
    pub error: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub code: Option<String>,
    pub messages: BTreeMap<String, String>,
    pub field_errors: BTreeMap<String, BTreeMap<String, Vec<String>>>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn envelope_keeps_legacy_fields_and_adds_locales() {
        let err = AppError::validation_error("A valid email is required");
        let body = err.envelope();
        assert!(!body.success);
        assert_eq!(body.error, "A valid email is required");
        assert_eq!(body.code.as_deref(), Some("validation_error"));
        assert_eq!(
            body.messages.get("en").map(String::as_str),
            Some("A valid email is required")
        );
        assert!(body.messages.contains_key("ar"));
    }

    #[test]
    fn validation_field_populates_bilingual_field_errors() {
        let err = AppError::validation_field(
            "priceUsd",
            "Price must be greater than zero",
            "السعر يجب أن يكون أكبر من صفر",
        );
        let body = err.envelope();
        assert_eq!(body.code.as_deref(), Some("validation_error"));
        let field = body
            .field_errors
            .get("priceUsd")
            .expect("field_errors must contain priceUsd");
        assert_eq!(
            field.get("en"),
            Some(&vec!["Price must be greater than zero".to_string()])
        );
        assert_eq!(
            field.get("ar"),
            Some(&vec!["السعر يجب أن يكون أكبر من صفر".to_string()])
        );
    }
}
