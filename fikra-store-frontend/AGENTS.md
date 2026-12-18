# Project rules

- Storefront is front-end only with in-memory mock data in `src/shared/lib/`; cart, favorites, orders and theme choices persist in localStorage (preview only, no backend).
- Demo constants (exchange rate, WhatsApp number, OTP) live only in `src/shared/lib/store-config.ts`.
- Colors come from the design tokens in `src/styles.css` (hex values from the design doc, not oklch).
- Package manager is pnpm; keep `pnpm-lock.yaml` in sync and do not add a second lockfile.
