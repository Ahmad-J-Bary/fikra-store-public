---
name: rust-patterns
description: Hexagonal Modular Monolith architecture and idiomatic Rust domain modeling patterns for store-backend. Use when designing or implementing domain entities, value objects, OrderStateMachine, application ports/use cases, or infrastructure/HTTP adapters in store-backend.
---

# Rust Patterns (store-backend Hexagonal Architecture)

Keep business invariants pure, testable without I/O, and strictly isolated from Axum and SQLx.

## Dependency direction (non-negotiable)

```text
adapters/http  --->  application  --->  domain
infrastructure --->  application  --->  domain
```

- **`domain/`**: zero dependencies on `axum`, `sqlx`, `reqwest`, or `dotenvy`. Contains entities, value objects (`PhoneE164`, `Money` / `Decimal`), `OrderStateMachine`, and typed domain errors.
- **`application/`**: defines `ports/` traits (`OtpProvider`, `ObjectStorage`, repository traits) and feature use cases separated into `admin/` and `storefront/`.
- **`infrastructure/`**: implements repository traits with `sqlx::PgPool`, OTP adapters (`LightOtp`, `MetaWhatsApp`, `SmsHala`, `Mock`), R2/S3 `ObjectStorage`, Argon2id hashing, and centralized `AppConfig`.
- **`adapters/http/`**: thin Axum 0.8 handlers, session extractors (`AdminSessionGuard`, `CustomerSessionGuard`), `utoipa` schemas, and `ApiError` mapping into `ErrorEnvelope`.

## Key Rust idioms for this codebase

1. **Make illegal states unrepresentable:** Model order transitions (`new -> confirmed | rejected | cancelled`, `confirmed -> completed`) in `OrderStateMachine::transition(...)` inside `domain/`, returning a dedicated transition error rather than string comparisons in handlers.
2. **Parse, don't validate repeatedly:** Parse `PhoneE164`, non-empty slugs, positive quantities, and allowed `client_mode` at the boundary into validated newtypes/enums before passing into use cases.
3. **Separate Admin vs Storefront DTOs:** Never reuse an Admin response struct on `/api/v1/public/*` or `/api/v1/customer/*`; keep DTOs distinct per boundary.
4. **Explicit error enums via `thiserror`:** Map domain/application failures cleanly to HTTP status codes and stable machine-readable `ErrorEnvelope.code` values without leaking internal SQLx or provider strings to clients.
