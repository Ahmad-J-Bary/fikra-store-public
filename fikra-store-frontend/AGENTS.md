# Project rules

- Storefront talks to the Rust API. Homepage banners and section flags come from `GET /api/v1/home`.
- Cart, favorites, theme, and working hours still persist in localStorage for this stage.
- Demo constants (exchange rate, WhatsApp number, OTP) live only in `src/shared/lib/store-config.ts`.
- Colors come from the design tokens in `src/styles.css` (hex values from the design doc, not oklch).
- Package manager is pnpm; keep `pnpm-lock.yaml` in sync and do not add a second lockfile.
- Shared packages live under `packages/`. Presentational components live in `packages/ui/src/components`. Connected wrappers stay in `src/modules` and `src/shared/kit.tsx`. Routes stay in `src/routes` as TanStack files.
