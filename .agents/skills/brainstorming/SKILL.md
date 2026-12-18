---
name: brainstorming
description: Structured pre-design and pre-feature ideation workflow for mvp-store. Use before creating new features, architecture changes, API contracts, UI flows, or major refactors whenever requirements, trade-offs, or scope boundaries are not yet locked, even if the user only asks for options or "let's think through this".
---

# Brainstorming

Stress-test assumptions, compare concrete trade-offs, and converge on a minimal, reversible design before writing specifications or code.

## When to apply and when to skip

- **Apply** before `FEAT-001`..`FEAT-004`, UI direction decisions, contract changes, or multi-repo workflow changes.
- **Skip** for mechanical bug fixes or tasks whose spec and acceptance criteria are already locked.
- Respect the root `AGENTS.md` / `request-router` gate: classify before modifying files or running project commands.

## Workflow

1. **Ground in existing invariants first**
   Check locked project decisions so brainstorming never re-opens settled MVP constraints without cause:
   - Single independent store (no multi-tenancy, no payment gateways, no digital inventory counts — availability states only, single configured currency).
   - Two repos (`store-backend` + `store-clients`), Caddy Same-Origin cookies for web, OS Keyring bearer tokens for Tauri.
   - OTP at checkout only; customer cancel only while `new`.
2. **Challenge necessity and complexity**
   Ask before proposing custom code:
   - Can an existing library, database constraint, or single SQL transaction replace stateful app logic?
   - What breaks on upgrade, offline reconnect, or concurrent requests?
   - Which choices are hard to reverse (`DB schema`, `OpenAPI contract`, `token storage`, `repo boundaries`)?
3. **Compare 2–3 viable options**
   For each undecided product or architecture choice, list:
   - Option, mechanism, operational/security cost, and reversibility.
   - Mark the recommended option and explain the concrete cost of the alternative.
4. **Ask only material questions**
   Do not ask chore questions you can resolve safely from repo conventions. Ask concise selectable options only for genuine product, brand, scope, or security trade-offs.
5. **Anchor the concept brief**
   Summarize agreed decisions, explicit non-goals, and open risks before moving to `writing-plans` or `egm-draft`.
