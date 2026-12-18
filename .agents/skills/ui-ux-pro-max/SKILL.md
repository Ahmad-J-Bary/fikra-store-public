---
name: ui-ux-pro-max
description: Bridge to the installed UI/UX Pro Max design-intelligence search tool for accessibility, typography, RTL styles, component bugs, and shadcn/Tailwind guidance. Use when researching UI palettes, font pairings, UX accessibility checks, or Syrian Glass (DR-006) implementation decisions in mvp-store.
---

# ui-ux-pro-max (mvp-store bridge)

Use the global skill at `C:\Users\ahmad\.claude\skills\ui-ux-pro-max\SKILL.md` and invoke:

```bash
py -3 "C:\Users\ahmad\.claude\skills\ui-ux-pro-max\scripts\search.py" "<query>" --domain ux
```

## mvp-store defaults

- Product: Arabic RTL e-commerce, Syrian Glass (DR-006).
- Stack queries: `--stack nextjs`, `--stack shadcn`, `--stack html-tailwind`.
- RTL: add `--rtl` to `--domain style` or `--domain product` (not with `--design-system`).
- Persist design notes under `docs/design/` when the user approves documentation work.

## Pre-delivery

Read `references/pro-rules.md` in the global skill folder before marking UI slices complete.