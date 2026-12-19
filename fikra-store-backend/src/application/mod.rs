//! Use cases. Handlers call these functions. SQL stays in `infrastructure::db`.
//! This layer does not import Axum. Domain modules stay free of Axum and SQLx.

pub mod catalog;
pub mod checkout_otp;
pub mod customers;
pub mod home;
pub mod identity;
pub mod marketers;
pub mod media;
pub mod notifications;
pub mod orders;
pub mod ports;
pub mod rate;
pub mod settings;
