//! Pure domain rules. No Axum, SQLx or reqwest imports belong in this layer.

pub mod catalog;
pub mod customers;
pub mod error;
pub mod home;
pub mod identity;
pub mod marketers;
pub mod orders;
pub mod settings;

pub use error::DomainError;

/// Digits only, for comparing phone numbers.
pub fn digits_only(raw: &str) -> String {
    raw.chars().filter(|c| c.is_ascii_digit()).collect()
}
