---
name: rust-testing
description: Risk-based Rust testing strategy for store-backend using unit/property tests, SQLx live PostgreSQL integration tests, mock ports, and OpenAPI contract tests. Use whenever adding or updating tests or verifying backend features (FEAT-001..FEAT-004).
---

# Rust Testing (store-backend)

Prioritize high-risk invariants—money calculations, state machines, atomic OTP checks, session isolation, and OpenAPI schema integrity—without writing ceremonial tests with mocked SQL.

## Test pyramid for store-backend

1. **Domain Unit & Property Tests (`domain/`):**
   - Test every valid and invalid transition in `OrderStateMachine`.
   - Use property-based tests (`proptest`) for monetary calculations, line totals, and `expected_total` comparisons (`Decimal` precision, non-negative bounds).
2. **Application Use-Case Tests with Port Fakes:**
   - Implement clean in-memory fakes for `OtpProvider` and `ObjectStorage` to test retry/failure handling, mock-prod guardrails, and WhatsApp URL assembly.
3. **Real PostgreSQL Integration Tests (`tests/`):**
   - Never mock PostgreSQL for SQLx queries or concurrency guards. Run against real PostgreSQL 17:
     - Full OTP lifecycle: generation -> expiration -> 5-attempt lockout -> concurrent verification race -> previous-challenge invalidation -> hourly cap.
     - Order checkout: server-authoritative price lookup, `409 Conflict` when `expected_total` differs, `sold_out`/`archived` rejection, `idempotency_key` replay, and customer ownership (`Customer A` cannot read/cancel `Customer B` order -> `404`).
     - Migration check: `0001..latest` cleanly applies to an empty database (`cargo test --test migrations -- --ignored`).
4. **OpenAPI & Contract Tests:**
   - Assert `openapi_document()` builds with zero DB/env state, matches crate version, and contains no unexpected metadata (`export_openapi` + `git diff --exit-code -- openapi/openapi.json`).
5. **Honesty rule:** Always distinguish unit tests passed from `#[ignore]` live-DB tests; if PostgreSQL was not running locally, state that live DB integration tests remain unexecuted.
