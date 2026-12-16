//! Use cases and the ports they need. This layer may call the domain and the ports,
//! never Axum or SQLx directly.

pub mod catalog;
pub mod checkout_otp;
pub mod customers;
pub mod marketers;
pub mod orders;
pub mod ports;
pub mod settings;
