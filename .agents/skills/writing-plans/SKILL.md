---
name: writing-plans
description: Produce step-by-step, file-exact implementation plans before coding features, migrations, or refactors. Use whenever a feature spec (such as FEAT-001 through FEAT-004), multi-file change, or security-sensitive task needs concrete tasks, test cases, contract checks, and verification gates before execution starts.
---

# Writing Plans

Turn approved requirements and architecture specs into an executable, verifiable sequence of small slices so implementation never guesses schemas, endpoints, or edge cases mid-edit.

## Required inputs to verify first

- Feature card or architecture spec (`store-backend/docs/features/FEAT-*.md`, `store-clients/docs/`).
- Threat model & security rules (`store-backend/docs/07-security-threat-model.md`, `store-clients/docs/04-client-security-testing-and-release.md`).
- Current repository boundaries (`store-backend/Cargo.toml`, `store-backend/migrations/`, `store-clients/contracts/openapi.json`).

## Plan structure (use for every implementation plan)

1. **Scope & Non-Goals**
   - Exact feature/phase target and what is explicitly deferred.
2. **Open Decisions / Contract Gates**
   - Any schema, OpenAPI DTO, localization, or UI token choice that must be locked before Step 1.
3. **Ordered Slices (Small, Independently Verifiable)**
   For each slice, specify:
   - **Files to create or modify** (exact paths).
   - **Behavior & invariants** (domain rules, error codes, atomic DB boundaries, RTL/UI constraints).
   - **Security & anti-pattern checks** (rate limits, auth guards, secret handling, no blocking async calls).
   - **Tests to write first or alongside** (unit/property tests, SQLx integration tests, Vitest/contract tests).
   - **Exact verification command** and expected pass condition.
4. **Cross-Repo Contract Sync**
   - When `store-backend` OpenAPI changes: `cargo run --bin export_openapi` -> `pnpm contracts:sync` -> `pnpm contracts:check` -> `pnpm typecheck`.
5. **Independent Review Gate**
   - State when an independent reviewer (`egm-review` / security review) is required before marking the phase complete (mandatory for `High`/`Critical` risk such as `FEAT-001` Auth/OTP and `FEAT-002` uploads).
