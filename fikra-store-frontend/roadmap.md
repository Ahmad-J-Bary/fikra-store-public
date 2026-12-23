# Roadmap

> Status: Live full-stack store (`fikra-store-backend` + `fikra-store-frontend` with shared `@fikra/*` packages). This file replaces the earlier front-end-only prototype roadmap.

- [x] Backend hexagonal ports (`Store`, `OrderTx`, `MediaQuotaTx`, `MailSender`, `WhatsAppSender`, `FileStorage`, `RateLimiterPort`).
- [x] Real email/password authentication with Argon2, SHA-256 session tokens, `cookie` and `client_mode: "token"` Bearer modes, and password reset.
- [x] OpenAPI 3.0.3 export (`export_openapi`) and generated `@fikra/api-client` package.
- [x] Shared frontend packages (`@fikra/api-client`, `@fikra/hooks`, `@fikra/i18n`, `@fikra/lib`, `@fikra/query`, `@fikra/services`, `@fikra/types`, `@fikra/ui`, `@fikra/utils`).
- [x] Unslop UI polish pass, `DEMO_OTP` removal, DB-checked `/health`, cross-origin mutation check, bilingual `field_errors`, list pagination (`limit`/`offset`), and `Idempotency-Key` support for orders.
- [ ] Finish moving remaining screen state to `@fikra/query`.
- [ ] Split `Store` port into smaller domain traits (`CatalogStore`, `OrderStore`, `IdentityStore`, ...).
- [ ] Expand contract tests across all OpenAPI operations and frontend component tests.
- [ ] Move storefront and admin web apps to Next.js 16 (when approved).
