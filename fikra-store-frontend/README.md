# متجر فكرة — FIKRA STORE

Arabic-first storefront prototype (customer storefront + store admin) built with TanStack Start, React 19, Tailwind CSS v4 and shadcn/ui components.

Front-end only: all data is mock data, all behaviour is simulated in the browser.

## Development

Requires Node.js 20+ and pnpm.

```sh
pnpm install
pnpm dev      # http://127.0.0.1:8080
pnpm test     # vitest
pnpm build    # production build
```

## Demo access

- Customer: phone + OTP `123456` (or "Use demo customer").
- Admin: any password of 8+ characters (or "Use demo admin").

Demo constants (exchange rate, WhatsApp number, OTP) live in `src/shared/lib/store-config.ts`.
