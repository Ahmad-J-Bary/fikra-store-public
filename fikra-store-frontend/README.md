# متجر فكرة — FIKRA STORE

Arabic-first storefront and store admin built with TanStack Start, React 19, Tailwind CSS v4, shadcn/ui, and shared `@fikra/*` workspace packages. Connected to the live Rust/Axum/PostgreSQL API in `../fikra-store-backend` via the generated OpenAPI client (`@fikra/api-client`).

## Development

Requires Node.js 20+ and pnpm.

```sh
pnpm install
pnpm dev            # http://127.0.0.1:8080 (proxies /api and /media to 127.0.0.1:3000)
pnpm typecheck      # tsc --noEmit
pnpm test           # vitest
pnpm generate:api   # regenerate packages/api-client from backend OpenAPI
pnpm build          # production build
```

Override defaults with `FIKRA_DEV_PORT` (for example `8090`) and `FIKRA_API_PROXY` (for example `http://127.0.0.1:3010`).

## Authentication

- Live login uses **email and password** backed by PostgreSQL sessions (`HttpOnly` cookie for web, optional `client_mode: "token"` Bearer session for apps).
- OTP is not used in the live API.
- On Windows, `start-fikra.cmd` starts Docker PostgreSQL, `fikra-store-backend`, and this frontend.
