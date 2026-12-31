---
name: fikra-backend
description: Work on the Fikra Store Rust API in fikra-store-backend. Use when changing orders, catalog, customers, marketers, media, sessions, OTP, migrations, or Axum handlers in this repository.
---

# Fikra backend

This repository is the current store, not the newer mvp-store layout. The API crate is `fikra-store-rust` under `fikra-store-backend`.

## Stack

- Axum 0.7, Tokio, SQLx 0.8, PostgreSQL 17
- Local disk uploads under the media directory
- Session cookie `session` (store a hash of the token), Argon2 hashes
- WhatsApp Cloud API is optional in development and required in production

## Layout

- `src/domain` — pricing, order state machine, phone digits, catalog visibility
- `src/application` — use cases. Orders, customers, and marketers are folders with a `mod.rs` re-export
- `src/adapters/http` — routers and JSON. Catalog and media are folders
- `src/infrastructure/db` — SQL folders per area
- `src/config.rs` — the only place that reads environment variables

## Change rules

1. Keep behavior unless the user asked to change it.
2. Recompute order prices on the server.
3. Put new SQL in the matching `infrastructure/db` module and re-export it from that module's `mod.rs`.
4. Run `cargo check` in `fikra-store-backend` after Rust edits.
5. Live tests need `DATABASE_URL` for the store database on port 5433. If Postgres is down, say the live tests were not run.

## Local run

Postgres listens on `127.0.0.1:5433`. This machine often already uses ports 3000 and 8080, so the API may need `SERVER_ADDR=127.0.0.1:3010` and the storefront `FIKRA_DEV_PORT=8090` with `FIKRA_API_PROXY=http://127.0.0.1:3010`.

Set `DATABASE_URL` explicitly. A machine-level value can point at a different Postgres user, and dotenv does not override a variable that is already set.
