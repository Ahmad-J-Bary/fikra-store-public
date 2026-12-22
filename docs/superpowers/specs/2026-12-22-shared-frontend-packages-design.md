# Shared frontend packages design

Date: 2026-12-22
Status: approved
Phase: 2 of the Fikra rewrite

## Intent

Prepare the current Fikra Store frontend so the same React screens, data layer, and API contract can later run in Next.js web apps and in Tauri apps built with Vite.

The live store stays on TanStack Start during this phase. The work is a restructure: shared packages, a typed API client, TanStack Query as the data cache, and screens that no longer import the TanStack router. No business capability is added or removed.

The owner chose this path because a full jump to Next.js now would rewrite routing, server rendering, cookies, and every connected screen at the same time. The current app already has React 19, TanStack Query wiring, Vite, and `@fikra/*` packages. Those pieces should be made framework-neutral first.

## Why this shape

Today:

- One TanStack Start app in `fikra-store-frontend` serves storefront and admin.
- Workspace packages already exist: `@fikra/ui`, `@fikra/types`, `@fikra/services`, `@fikra/hooks`, `@fikra/i18n`, `@fikra/lib`, `@fikra/utils`.
- `@fikra/ui` is already presentational. It does not import the router, services, or hooks.
- About 51 files under `src/modules` still import `@tanstack/react-router`. Those screens cannot move to Next.js or Tauri until that import is gone.
- `QueryClient` is created per request, but most data still loads through route loaders and `useState` hooks such as `useHome` and `useLive`.
- Cookie login uses `credentials: "include"` in `@fikra/lib`.
- Phase 1 exported `fikra-store-backend/openapi/openapi.json`. Paths and auth are listed. Success bodies are still generic objects, so a generated client would not know product, order, or session shapes.
- i18n is Arabic only (`Lang = "ar"`).
- Local run stays API `3010` and storefront `8090`.

## Goals

- Keep every current storefront and admin screen working on the live TanStack Start app.
- Make shared packages usable later by Next.js and by a Vite/Tauri shell without importing Next, TanStack Start, or Tauri.
- Fill OpenAPI request and response schemas from the live handlers, without changing payload shapes.
- Generate typed API client code from that OpenAPI document.
- Put TanStack Query in a shared package and use it as the client cache, while keeping current visible loading and error behavior.
- Remove `@tanstack/react-router` imports from `src/modules`.
- Keep cookie login, current URLs, Arabic copy, and local-only cart, favorites, and addresses.

## Non-goals

- Next.js `storefront-web` or `admin-web` scaffolding.
- Tauri apps, keyring storage, or offline snapshots.
- English dictionaries or a language switch.
- OTP.
- New catalog pagination, cache headers, Origin checks, or other API behavior changes.
- Moving packages to a repo-root `packages/` tree.
- Deleting the TanStack Start app.
- Changing prices, roles, order rules, or admin workflows.

## Anti-goals

- A generated client that types every success body as `object`.
- Shared UI or query packages that import `@tanstack/react-router`, `next/*`, or `@tauri-apps/*`.
- Switching the live web app from cookie sessions to Bearer tokens.
- A second live web framework during this phase.

## Constraints

- Work only in `old-fikra-store`.
- Do not add OTP.
- Do not add a git remote.
- Do not kill whatever is already bound to ports 3000 or 8080.
- `packages/ui` must not import the router, `useApp`, or services.
- Do not print secrets, tokens, or passwords.
- Discuss later phases before starting Next.js or Tauri.
- Commit only if the owner asks.

## Approaches considered

### 1. Shared packages first, keep TanStack Start live

Enrich OpenAPI, generate the client, split query and navigation, and leave the current app as the only web runtime. Next.js comes later, after these packages exist.

Trade-off: the live store stays on TanStack Start for one more phase. The later Next.js move becomes a routing and rendering change, not a rewrite of every screen and fetch.

This is the approach the owner picked.

### 2. Start Next.js apps now

Create storefront and admin Next.js apps and port routes while TanStack Start still runs.

Trade-off: two web frameworks at once, while 51 module files still import the TanStack router. High chance of breaking login, SSR, and WhatsApp preview links.

### 3. Dual-run, route by route

Scaffold Next.js beside TanStack Start and migrate one URL at a time.

Trade-off: safer than a big-bang cutover, but still needs the package split first. Otherwise TanStack imports get copied into Next.js.

## Package split

Keep the pnpm workspace in `fikra-store-frontend`. Keep the `@fikra/*` names. Add only the packages this phase needs.

| Package | Role after this phase |
|---|---|
| `@fikra/ui` | Presentational React. No router, no fetch, no `useApp`. |
| `@fikra/utils` | Pure helpers. |
| `@fikra/i18n` | Arabic dictionaries and `translate`. |
| `@fikra/types` | Zod schemas and UI/domain types. This is the validation package. |
| `@fikra/lib` | Low-level HTTP helpers that stay free of React: origin, media URLs, error envelope parsing. |
| `@fikra/api-client` | Generated OpenAPI types plus typed calls for every live `/api/v1` route the current app uses. Cookie mode for web. Optional Bearer header for a later Tauri client. |
| `@fikra/services` | Domain wrappers and the current API-to-UI transforms. Calls `@fikra/api-client`. Public and admin entry points stay. |
| `@fikra/query` | TanStack Query keys, query functions, and hooks. No router. |
| `@fikra/hooks` | Cart, auth, home, and live refresh hooks that sit on query/services and do not import the router. |

`src/shared/*` re-exports may stay so existing screens keep compiling while imports move.

Offline is not a package in this phase. Cart, favorites, theme, addresses, and search history stay in `localStorage` as they do today.

## OpenAPI and the generated client

Phase 1 OpenAPI is a path inventory. This phase makes it a contract:

- Every live JSON route used by the frontend gets request and response schemas that match the current handlers.
- Health stays text `OK`. The OpenAPI health entry must say that, not a JSON object.
- Error responses keep the compatible envelope: `success`, `error`, `code`, plus `messages` and `field_errors`.
- Export still writes `fikra-store-backend/openapi/openapi.json`.
- A frontend generate script reads that file and writes types into `@fikra/api-client`.
- Generator choice, left as a builder call unless a later review objects: `openapi-typescript` for types, with the existing `request()` transport. Do not generate a second hook layer that bypasses `@fikra/services`.

The current transform layer stays. UI models such as `Product.priceUsd` do not have to become the raw API JSON in this phase.

The live web client keeps cookie credentials. `@fikra/api-client` may accept an optional Bearer token so a later Tauri app can use `client_mode=token`. The TanStack Start app does not switch to token mode.

## Navigation split

`src/modules` must stop importing `@tanstack/react-router`.

The app shell provides a small navigation adapter:

- `AppLink` takes a path string such as `/product/some-slug` and renders the current framework link.
- Navigate and current-path helpers live in the TanStack Start app, not in shared packages.
- Presentational pieces in `@fikra/ui` keep receiving links as props or as a link component.

Visible URLs stay the same: `/`, `/shop`, `/product/...`, `/admin/...`, and the rest of the Phase 0 inventory.

TanStack route files under `src/routes` may keep using TanStack Start. They are the app shell for this phase.

## Query

`@fikra/query` owns cache keys and fetch hooks for catalog, home, session, orders, and admin lists that the current screens already load.

Rules:

- One `QueryClient` per SSR request stays. A module-level client must not leak session data across requests.
- Cookie fetches stay credentialed.
- Screens may keep route loaders where SSR already needs the data. Loaders should fill the same query cache the client later reads.
- `useLive` may stay for admin polling if moving it onto Query would change refresh timing. If it moves, the visible interval and hidden-tab pause stay the same.
- No new user-facing loading states, empty states, or error copy.

## Compatibility

- Current `/api/v1` paths stay.
- Login, register, logout, `/me`, password reset, and marketer login stay cookie-based on the web app.
- The frontend still reads `error` and `code`, and may fall back to `messages.ar`.
- Admin session checks stay real-session checks. Do not restore a built-in admin password.
- Demo OTP leftovers in admin security UI stay untouched unless a file must move for the package split. This phase does not add or revive OTP.

## Verification

From `fikra-store-frontend`:

- `pnpm typecheck`
- `pnpm test`
- `pnpm build`

Also:

- OpenAPI export still succeeds.
- Generated client types compile.
- A search of `fikra-store-frontend/packages` and `fikra-store-frontend/src/modules` finds no `@tanstack/react-router`, `next/`, or `@tauri-apps` imports.
- Live checks on the current ports: storefront `8090`, API `3010`. Home, shop, product, cart, login, account, admin login, and one admin list still work with cookie sessions.

Full-repo `pnpm lint` may still fail on older Prettier issues. That is not a Phase 2 regression unless this phase introduces new lint errors in touched files.

## Later phases, not this one

- Phase 3: Next.js 16 `storefront-web` and `admin-web`, server-rendered public metadata, same packages.
- Phase 4: Tauri apps on Vite, keyring sessions, offline snapshots and budgets.
- Phase 5: remove the TanStack Start app after Next.js covers the routes, then docs and measured performance.

## Left to the builder

- Exact file names inside the new packages, as long as the package roles above hold.
- Whether `@fikra/lib` stays a separate package or becomes the transport folder of `@fikra/api-client`, as long as React-free HTTP helpers remain importable without Query.
- The generate-script command name.
- How many screens move onto Query in the first implementation batch, as long as every current screen still loads the same data and the query package exists for later Next.js and Tauri apps.

## Approval

This document is the Phase 2 design. Implementation starts only after the owner approves it.
