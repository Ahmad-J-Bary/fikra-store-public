---
name: rust-best-practices
description: Production Rust engineering standards for store-backend. Use whenever writing or reviewing Rust modules, error handling, AppConfig, logging/tracing, Cargo dependencies, or clippy compliance in store-backend.
---

# Rust Best Practices (store-backend)

Write predictable, panic-free, auditable Rust that compiles cleanly under `cargo clippy --all-targets -- -D warnings`.

## Mandatory practices

1. **No panics in request or startup paths:** Forbid `.unwrap()`, `.expect()`, and unchecked slice indexing in production handlers, services, and repositories; propagate typed `Result` values using `?` and `thiserror`.
2. **Single configuration boundary:** Only `src/infrastructure/config.rs` (`AppConfig`) may read `std::env::vars()` or `.env`. All other modules accept `&AppConfig` or narrowed sub-configs.
3. **Redact secrets in `Debug` and `tracing`:** Any struct holding secrets (`AppConfig`, OTP keys, R2 keys, session tokens, OTP codes) must implement `fmt::Debug` manually with `"<redacted>"`. Never log plaintext OTP codes, raw session tokens, or `DATABASE_URL`.
4. **Keep functions and transactions narrow:** Split large handlers into validated extractors -> application service -> small SQLx queries. Use `#[tracing::instrument(skip(...))]` carefully so sensitive inputs are skipped.
5. **Minimal dependency surface:** Do not add crates when existing workspace crates (`axum`, `sqlx`, `serde`, `time`, `uuid`, `rust_decimal`, `thiserror`, `tracing`, `tokio`) already solve the requirement cleanly. Always run `cargo fmt --all --check` and `cargo clippy --all-targets -- -D warnings`.
6. **UUIDv7 in Rust:** PostgreSQL 17 lacks built-in `uuidv7()`, so always generate entity IDs in Rust with `uuid::Uuid::now_v7()`.
