---
name: fikra-frontend
description: Work on the Fikra Store TanStack frontend in fikra-store-frontend. Use when changing packages, routes, home banners, API services, Vite ports 8090/3010, or storefront and admin screens in this repository.
---

# Fikra frontend

This app is TanStack Start, not Next.js. Keep `src/routes` as TanStack files. Do not add `page.tsx`, `layout.tsx`, or Next `[id]` folders.

## Workspace

The pnpm workspace lives in `fikra-store-frontend`. Packages:

- `@fikra/types` — Zod schemas and `z.infer` types. No React.
- `@fikra/lib` — HTTP transport, `mediaUrl`, API origin.
- `@fikra/services` — domain calls. Public entry `@fikra/services/public`, admin entry `@fikra/services/admin`.
- `@fikra/hooks` — `useHome`, `useCart`, `useAuth`. No JSX screens.
- `@fikra/ui` — presentational components only.
- `@fikra/i18n` — Arabic dictionaries and `translate`.
- `@fikra/utils` — pure helpers such as `cn` and `phoneDigits`.

`ui` must not import services, hooks, or the router. `types` must not import React.

## Local run

This machine often already uses ports 3000 and 8080. Run the storefront on `FIKRA_DEV_PORT=8090` with `FIKRA_API_PROXY=http://127.0.0.1:3010`. SSR cannot use the Vite proxy, so server fetches need that absolute origin.

## Home banners

Homepage slides and section flags come from `GET /api/v1/home`. Do not treat `localStorage` as banner truth. Admin writes use the real admin session. Do not call `ensureAdminSession` to publish homepage content.

## Checks

From `fikra-store-frontend`: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.
