---
name: executing-plans
description: Disciplined execution workflow for carrying out approved implementation plans in verified batches. Use whenever implementing an approved plan, Phase milestone, or feature card across store-backend or store-clients so checks pass at every step and scope drift is caught immediately.
---

# Executing Plans

Execute approved plans cleanly in small batches without skipping verification, silencing failing checks, or silently widening scope.

## Execution protocol

1. **Confirm baseline before editing**
   - Verify the target repo's working tree (`git status`) and ensure you are inside the approved scope from `request-router`.
   - Re-read the target plan slice and the exact files you will modify.
2. **Work in focused batches**
   - Implement one coherent vertical slice (for example: domain model + unit tests -> SQLx repo + integration tests -> HTTP adapter + OpenAPI).
   - Keep backend (`store-backend`) and frontend (`store-clients`) edits cleanly separated in their respective Git repositories.
3. **Verify each slice immediately**
   - Run the slice's exact checks after final edits:
     - Rust: `cargo fmt --all --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test --all-targets` (plus `--ignored` against PostgreSQL when migrations/queries are touched), `cargo run --bin export_openapi`.
     - Clients: `pnpm contracts:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
   - Never cite a check as passing unless you ran it after your final edit and saw it pass.
4. **Handle blockers and scope changes honestly**
   - If an unexpected dependency, schema mismatch, or security/contract conflict arises, stop and surface it rather than inventing workarounds.
   - If scope or risk changes materially, pause and re-run `request-router` classification.
5. **Prepare clean commits only when authorized**
   - Never commit `.env`, keys, `target/`, `.next/`, or unrelated dirty files.
   - Sync OpenAPI (`export_openapi` -> `contracts:sync`) whenever API shapes change.
