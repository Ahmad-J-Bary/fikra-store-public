---
name: rust-async-patterns
description: Tokio, Axum 0.8, and SQLx 0.8 async concurrency and safety patterns for store-backend. Use whenever implementing async handlers, Argon2id password hashing, image transcoding, external HTTP OTP/R2 calls, rate limiting, or SQLx transactions.
---

# Rust Async Patterns (Tokio + Axum + SQLx)

Never block the Tokio executor, never hold database transactions across external network calls, and enforce concurrency bounds everywhere work can be amplified.

## Rules & mechanisms

1. **CPU-heavy work belongs in `spawn_blocking` + bounded `Semaphore`:**
   - **Argon2id verification/hashing (`FEAT-001`):** Wrap in `tokio::task::spawn_blocking` guarded by `tokio::sync::Semaphore` (4 permits per `07-security-threat-model.md`) to prevent CPU/RAM exhaustion under login floods.
   - **WebP image decoding/re-encoding (`FEAT-002`):** Decode and re-encode images inside `spawn_blocking` after checking payload limits (`<= 5MB`).
2. **Never hold a PostgreSQL transaction open across external HTTP calls:**
   - For OTP requests: write/invalidate challenge in PostgreSQL first (or verify rate limits), release the DB transaction, call `OtpProvider::send_otp(...)` with an explicit timeout (`<= 10s`), and handle failure cleanly without holding row locks across network I/O.
   - For R2 uploads: validate Magic Bytes + transcode in memory, upload to R2, then record `product_images` in PostgreSQL (cleaning up orphaned R2 object on DB failure).
3. **Atomic SQL for concurrency-sensitive counters:**
   - Never do `SELECT attempts -> check in Rust -> UPDATE attempts` for OTP verification. Use one atomic SQL `UPDATE` checking `consumed_at IS NULL AND expires_at > now() AND attempts < max_attempts` inside a transaction so concurrent verification attempts cannot bypass `max_attempts = 5`.
   - Same rule for checkout idempotency (`UNIQUE (customer_id, idempotency_key)`).
4. **Explicit timeouts and bounded clients:**
   - Build one shared `reqwest::Client` with connect/request timeouts (`10s`) and connection pooling rather than creating clients per request.
   - Apply request body limits and handler timeouts via `tower-http` / Axum layers.
5. **Cancellation & cleanup safety:** Assume any HTTP future can be dropped mid-`.await` if the client disconnects; keep DB mutations transactional and idempotent.
