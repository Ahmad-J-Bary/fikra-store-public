# متجر فكرة — FIKRA STORE

Arabic-first storefront and store admin built with TanStack Start, React 19, Tailwind CSS v4, shadcn/ui, and shared `@fikra/*` workspace packages. Connected to the live Rust/Axum/PostgreSQL API in `../fikra-store-backend` via the generated OpenAPI client (`@fikra/api-client`).

The customer store and the admin panel are separate apps. They share packages, and they keep separate session cookies (`session` and `admin_session`).

## Development

Requires Node.js 20+ and pnpm.

```sh
pnpm install
pnpm dev            # storefront, http://127.0.0.1:8080 (proxies /api and /media to 127.0.0.1:3000)
pnpm dev:admin      # admin, http://127.0.0.1:8091/admin
pnpm typecheck      # storefront and admin
pnpm test           # vitest
pnpm generate:api   # regenerate packages/api-client from backend OpenAPI
pnpm build          # production build of both apps
```

Override defaults with `FIKRA_DEV_PORT` (for example `8090`), `FIKRA_ADMIN_PORT` (default `8091`), `FIKRA_API_PROXY` (for example `http://127.0.0.1:3010`), and `VITE_STORE_ORIGIN` (admin links back to the store).

## Authentication

- Live login uses **email and password** backed by PostgreSQL sessions (`HttpOnly` cookie for web, optional `client_mode: "token"` Bearer session for apps).
- Store login writes the `session` cookie. Admin login writes the `admin_session` cookie. `/api/v1/auth/me` ignores the admin cookie.
- OTP is not used in the live API.
- On Windows, `start-fikra.cmd` starts Docker PostgreSQL, `fikra-store-backend`, the storefront on `8090`, and the admin app on `8091`.
- The storefront ships a web app manifest and a network-first service worker. `/api` and `/media` are never cached. The admin app does not register a service worker.
