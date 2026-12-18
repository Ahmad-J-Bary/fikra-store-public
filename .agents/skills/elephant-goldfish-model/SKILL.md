---
name: elephant-goldfish-model
description: Bridge to the installed Elephant-Goldfish Model (EGM) design and fresh-context Goldfish review workflow. Use for architecture drafting, major feature specs (FEAT-001..004), and independent fresh-context reviews to prevent confirmation bias, even when the user says "EGM", "Goldfish review", or asks for an independent design critique.
---

# Elephant-Goldfish Model (EGM)

Enforce fresh-context critique ("Goldfish" reviewers with zero shared conversation bias) alongside persistent design memory ("Elephant" context).

## Installed EGM plugin on this machine

Full EGM skills are installed at `C:\Users\ahmad\.gemini\config\plugins\egm\skills\`:
- `egm-brainstorm` — Interactive multi-lens ideation and RFC brief (`concepts_brief.md`)
- `egm-draft` — Section-by-section design specification (`design_draft.md`)
- `egm-review` — Five-phase fresh-context Goldfish review protocol (`egm-zoom-out`, comprehension, design critique, readiness)
- `egm-resolve` — Elephant triage (`PROPOSE FIX` vs `CONTEST` with file/line evidence)
- `egm-review-loop` / `egm-drift-report` — Iterative review & spec-vs-code drift auditing

Read the corresponding `SKILL.md` under `C:\Users\ahmad\.gemini\config\plugins\egm\skills\` before executing an EGM stage.

## Core Goldfish rules for mvp-store

1. **Fresh context is mandatory:** Spawn reviewers via the active harness subagent/delegation tool (`invoke_subagent` in Antigravity, `delegate_task` in T3 Code when independent models are configured) with **only** the target spec/artifact and explicit evaluation criteria — never pass prior justification or coaxing.
2. **Stress-test before agreeing:** Reviewers must lead with flaws, security holes, missing edge cases, concurrency races, and unnecessary complexity.
3. **No self-certification:** If the harness has no subagent tool or quota prevents spawning an independent reviewer, stop and mark the Goldfish review as incomplete rather than reviewing in the same context and calling it independent.
4. **Triage honestly:** Every finding ends as `Must Fix`, `Should Fix`, `Optional`, or `Contested` (with concrete file/decision evidence).
