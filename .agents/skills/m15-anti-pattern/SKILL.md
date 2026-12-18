---
name: m15-anti-pattern
description: Cross-stack anti-pattern detector for mvp-store covering Rust/Axum/SQLx, PostgreSQL, Next.js 16, React 19, Tailwind v4, and Tauri 2. Use during code review, design review, or implementation whenever checking for subtle concurrency, security, caching, or architecture traps.
---

# Anti-Pattern Checklist (Rust + Next.js + Tauri)

Catch high-cost architectural, security, and runtime mistakes early across both `store-backend` and `store-clients`.

## Backend anti-patterns (Rust / Axum / SQLx)

1. **Blocking the async executor:** Calling Argon2id, `std::fs`, or `image` decoding directly inside an `async fn` without `spawn_blocking` (plus `Semaphore` for Argon2id).
2. **Read-then-write OTP races:** Checking `attempts < 5` in Rust and updating later instead of an atomic `UPDATE ... WHERE attempts < max_attempts ... RETURNING`.
3. **Dynamic SQL string interpolation:** Formatting user input into SQL strings; always use parameterized `sqlx` bindings.
4. **Trusting client prices or totals:** Accepting item prices or `total_amount` from the client without recomputing from PostgreSQL and enforcing `409` vs `expected_total`.
5. **Trusting raw `X-Forwarded-For` from untrusted callers:** Only accept client IP headers from Caddy inside `TRUSTED_PROXY_CIDRS`.
6. **Panic/leak paths:** `.unwrap()` in handlers, logging secrets/OTP codes, or leaving Swagger UI active in `production`.

## Frontend & Tauri anti-patterns (Next.js 16 / React 19 / Tauri 2)

7. **Caching authenticated SSR responses:** Missing `dynamic = 'force-dynamic'` / `cache: 'no-store'` on customer/admin authenticated Next.js routes risks cross-user cache leaks.
8. **Service Worker poisoning:** Caching `/api/*`, `?_rsc=`, or ANY `admin-web` route in a Service Worker (`admin-web` must have NO Service Worker).
9. **Insecure token storage:** Storing Tauri bearer tokens in `localStorage` or unencrypted `tauri-plugin-store` JSON instead of OS Keyring; or sending `Authorization` headers in `web` mode (`httpOnly` cookies only).
10. **Cross-boundary leaks:** Importing `admin-*` into `storefront-*`, importing `next/*` or `@tauri-apps/*` inside `packages/*`, or trusting `contracts/openapi.json` without `contracts:check`.
11. **Hardcoded precision/currency assumptions:** Mixing integer minor units with `NUMERIC(18,2)` decimal strings without explicit conversion, or hardcoding currency symbols instead of reading `store_settings`.
12. **UI slop:** Purple/neon gradients, glassmorphism clutter, emoji UI icons, or directional `ml-*`/`left-*` breaking Arabic RTL.
