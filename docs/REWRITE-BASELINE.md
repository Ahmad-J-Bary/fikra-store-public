# Rewrite baseline

Phase 0 inventory of the live Fikra Store. This file records what the running code does today, which documents are stale, and where the current system differs from the rewrite target.

No architecture move, framework change, or OTP work is part of this baseline.

## Locked decisions

- Discuss each later phase and wait for approval before implementing it.
- Do not add OTP. Live login is email and password.
- Web destination, when that phase is approved: Next.js 16 with separate storefront and admin apps.
- Keep every current business capability unless a later approved change is required for the new architecture.
- Work stays inside this repository. Do not modify mvp-store, accounting-app, DarMenu, or site-editor-ui.

## Current tree

```text
old-fikra-store/
  fikra-store-backend/     Rust API, crate mvp-store-rust
  fikra-store-frontend/    TanStack Start app and @fikra/* packages
```

Local defaults used on this machine:

- PostgreSQL often on `127.0.0.1:5433`
- API often on `127.0.0.1:3010`
- Storefront often on `127.0.0.1:8090` with `FIKRA_API_PROXY=http://127.0.0.1:3010`

## Backend

### Stack

- Crate: `mvp-store-rust`, edition 2024
- Axum 0.7, Tokio, SQLx 0.8, PostgreSQL
- Layers already exist: `domain`, `application`, `infrastructure`, `adapters/http`
- `AppConfig` in `src/config.rs` is the runtime env reader
- Media is stored on local disk and served from `/media` with a one-year immutable cache
- Production refuses to boot without WhatsApp Cloud API credentials

### Hexagon status

The backend is structured behind ports in `src/application/ports.rs`:

- Application use cases call `Store`, `OrderTx`, `MediaQuotaTx`, `Clock`, `PasswordHasher`, `TokenHasher`, `MailSender`, `RateSource`, `WhatsAppSender`, `FileStorage`, and `RateLimiterPort` rather than importing SQLx directly.
- OpenAPI 3.0.3 export lives in `src/adapters/http/openapi.rs` and `src/bin/export_openapi.rs`.
- `Store` is currently one wide trait (~70 methods); splitting it into domain-scoped traits is tracked as follow-up work.

### Auth and identity

Live routes under `/api/v1/auth`:

| Method | Path | Behavior |
|---|---|---|
| POST | `/register` | Create a customer with email, password, name, and phone |
| POST | `/login` | Email and password |
| POST | `/logout` | Delete the session and clear the cookie |
| GET | `/me` | Current session user |
| POST | `/password/forgot` | Start a reset; development may return `resetUrl` when SMTP is unset |
| POST | `/password/reset` | Consume a hashed reset token and set a new password |

Other identity facts:

- Roles: `admin`, `customer`, `marketer`
- One cookie named `session`, `HttpOnly`, `SameSite=Lax`, `Secure` in production
- The cookie holds a raw token; the `sessions.token` column stores a SHA-256 hash
- Passwords use Argon2
- Admin routes require `role = admin`
- Marketer login is `POST /api/v1/marketers/login` and uses the same session cookie
- Login and password reset are rate-limited in process memory (`RateLimiterPort`)
- `client_mode: "token"` is supported alongside default `cookie` sessions; Bearer tokens are accepted via `Authorization: Bearer <token>`
- Mutating cookie-authenticated requests (`POST`/`PUT`/`PATCH`/`DELETE`) are checked against `Origin` (or `Referer` origin) using `cors_origins` and `public_store_url`
- `otp_challenges` was created in migration 0016 and dropped in migration 0023

### Live HTTP endpoints

Health:

- `GET /health`
- `GET /api/health`
- Both return the text `OK`. Neither checks the database.

Catalog and home:

| Method | Path | Auth |
|---|---|---|
| GET | `/api/v1/products` | Public; admin session may see drafts |
| POST | `/api/v1/products` | Admin |
| GET | `/api/v1/products/categories` | Public, tier filtered |
| GET | `/api/v1/products/:id` | Public by id or slug |
| PUT | `/api/v1/products/:id` | Admin write |
| DELETE | `/api/v1/products/:id` | Admin write |
| GET | `/api/v1/admin/categories` | Admin |
| PUT | `/api/v1/admin/categories/reorder` | Admin |
| PUT | `/api/v1/admin/categories/:slug` | Admin |
| DELETE | `/api/v1/admin/categories/:slug` | Admin |
| GET | `/api/v1/home` | Public banners and section flags |
| GET | `/api/v1/admin/home` | Admin |
| PUT | `/api/v1/admin/home/sections` | Admin |
| POST | `/api/v1/admin/banners` | Admin |
| PUT | `/api/v1/admin/banners/reorder` | Admin |
| PUT | `/api/v1/admin/banners/:id` | Admin |
| DELETE | `/api/v1/admin/banners/:id` | Admin |
| PUT | `/api/v1/admin/banners/:id/active` | Admin |

Product list filters: `category`, `search`, `featured`, `tier`, `phone`. The query has no `limit` or cursor. The SQL returns every matching row.

Settings, rate, media:

| Method | Path | Auth |
|---|---|---|
| GET | `/api/v1/settings` | Public branding |
| PUT | `/api/v1/admin/settings` | Admin |
| GET | `/api/v1/rate` | Public stored USD sell rate |
| PUT | `/api/v1/admin/rate` | Admin |
| POST | `/api/v1/admin/rate/refresh` | Admin |
| GET | `/api/v1/admin/media` | Admin |
| POST | `/api/v1/admin/media/upload` | Admin |
| DELETE | `/api/v1/admin/media/:id` | Admin, blocked when the file is in use |
| GET | `/media/...` | Public file bytes |

Uploads are identified by magic bytes. Images are capped at 10 MB, videos at 200 MB.

Orders and invoices:

| Method | Path | Auth |
|---|---|---|
| GET | `/api/v1/orders` | Customer; own orders only |
| POST | `/api/v1/orders` | Customer session required |
| GET | `/api/v1/orders/:no` | Customer; own order |
| POST | `/api/v1/orders/:no/cancel` | Customer; only while `new` |
| POST | `/api/v1/orders/:no/whatsapp` | Send stored invoice PDF |
| POST | `/api/v1/orders/:no/invoice-pdf` | Store invoice PDF bytes |
| GET | `/api/v1/invoices/:id` | Public invoice lookup by order id |
| GET | `/api/v1/admin/orders` | Admin |
| POST | `/api/v1/admin/orders/:no/status` | Admin |

Order create recomputes prices on the server from the customer tier. If `expected_total` is present and differs by more than 0.005, the API returns `total_mismatch`. There is no idempotency key on the create body.

Customers and merchants:

| Method | Path | Auth |
|---|---|---|
| GET | `/api/v1/customers/profile` | Customer |
| POST | `/api/v1/customers/profile` | Customer |
| GET | `/api/v1/customers/tier` | Phone tier lookup |
| GET | `/api/v1/customers/merchant-application` | Customer |
| POST | `/api/v1/customers/merchant-application` | Customer |
| GET | `/api/v1/admin/customers` | Admin |
| POST | `/api/v1/admin/customers/:id/tier` | Admin |
| GET | `/api/v1/admin/customers/tiers` | Admin |
| POST | `/api/v1/admin/customers/tiers` | Admin |
| GET | `/api/v1/admin/customers/applications` | Admin |
| POST | `/api/v1/admin/customers/applications/:id/reject` | Admin |
| GET | `/api/v1/admin/users` | Admin |

Approving a merchant is done by raising the customer tier. There is no separate approve endpoint.

Marketers:

| Method | Path | Auth |
|---|---|---|
| POST | `/api/v1/marketers/apply` | Public or signed-in customer |
| POST | `/api/v1/marketers/login` | Public |
| GET | `/api/v1/marketers/code/:code` | Public code info |
| GET | `/api/v1/marketers/me` | Marketer session |
| GET | `/api/v1/admin/marketers` | Admin |
| GET | `/api/v1/admin/marketers/defaults` | Admin |
| PUT | `/api/v1/admin/marketers/defaults` | Admin |
| POST | `/api/v1/admin/marketers/:id/approve` | Admin |
| POST | `/api/v1/admin/marketers/:id/reject` | Admin |
| POST | `/api/v1/admin/marketers/:id/status` | Admin |
| POST | `/api/v1/admin/marketers/:id/commissions/pay` | Admin |
| GET | `/api/v1/admin/marketers/:id` | Admin |
| PUT | `/api/v1/admin/marketers/:id` | Admin |

Notifications and activity:

| Method | Path | Auth |
|---|---|---|
| GET | `/api/v1/admin/notifications` | Admin; last 50 |
| GET | `/api/v1/admin/notifications/summary` | Admin |
| POST | `/api/v1/admin/notifications/read` | Admin |
| POST | `/api/v1/admin/notifications/read-all` | Admin |
| DELETE | `/api/v1/admin/notifications/:id` | Admin |
| GET | `/api/v1/admin/activity` | Admin |
| POST | `/api/v1/admin/activity` | Admin |

### Error envelope today

```json
{ "success": false, "error": "human message", "code": "optional_code" }
```

Current codes: `validation_error`, `unauthorized`, `forbidden`, `not_found`, `item_unavailable`, `invalid_coupon`, `invalid_transition`, `total_mismatch`, `service_unavailable`, `too_many_requests`, `internal_error`.

There is no `messages.ar` / `messages.en` object and no `field_errors` map. Some frontend paths still match failures by message text.

### Background behavior

- On boot: retry Postgres, run migrations, seed the admin account
- Every 5 minutes: refresh the live USD sell rate from `sp-today.com` unless the store is in manual rate mode
- After order create / invoice store: WhatsApp text to the store owner when Cloud API is configured
- Optional WhatsApp PDF send for an order
- Password reset mail through SMTP when configured
- Invoice PDF bytes stored against the order
- Notifications and activity rows written for admin operations
- Exchange rate can also be read from the last stored value when a live fetch fails

### Migrations

| File | Purpose |
|---|---|
| `0001_init.sql` | users, sessions, categories, products, orders, order items |
| `0002_media.sql` | media library |
| `0003_branding.sql` | store branding |
| `0004_branding_one_image.sql` | single logo |
| `0005_wholesale.sql` | wholesale pricing |
| `0006_wholesale_ranges.sql` | wholesale ranges, later reduced |
| `0007_notifications_activity.sql` | notifications and activity |
| `0008_tier_visibility.sql` | retail / half / wholesale visibility |
| `0009_customer_tiers.sql` | customer tiers by phone |
| `0010_product_sku_barcode.sql` | SKU and barcode |
| `0011_store_whatsapp.sql` | store WhatsApp number |
| `0012_marketers.sql` | marketers and defaults |
| `0013_order_statuses.sql` | order status set |
| `0014_merchant_applications.sql` | merchant join applications |
| `0015_approved_merchants_as_customers.sql` | approved merchants become customers |
| `0016_otp_challenges.sql` | OTP table, later dropped |
| `0017_order_number_seq.sql` | atomic `FK-` order numbers |
| `0018_drop_wholesale_min_qty.sql` | remove wholesale minimum quantity |
| `0019_product_colors.sql` | product colors |
| `0020_home_banners.sql` | home banners and section flags |
| `0021_store_exchange_rate.sql` | stored exchange rate |
| `0022_user_display_currency.sql` | profile display currency |
| `0023_email_password_auth.sql` | drop OTP, add password reset tokens |
| `0024_order_invoice_pdf.sql` | stored invoice PDF |
| `0025_order_payment_currency.sql` | order payment currency and rate snapshot |
| `0026_tier_price_required.sql` | require tier prices |
| `0027_marketer_apply_from_customer.sql` | marketer apply from a customer account |

### Tests

Live DB tests under `fikra-store-backend/tests/`:

- `auth.rs`
- `identity.rs`
- `orders.rs`
- `security.rs`
- `home.rs`

They need `DATABASE_URL` for the store database. There are no OpenAPI contract tests.

## Frontend

### Stack

- TanStack Start, React 19, Tailwind CSS 4, Vite
- One app serves storefront and admin
- pnpm workspace packages: `@fikra/ui`, `@fikra/types`, `@fikra/services`, `@fikra/hooks`, `@fikra/i18n`, `@fikra/lib`, `@fikra/utils`
- `@fikra/i18n` is Arabic only (`Lang = "ar"`)
- Checks: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`

### Storefront screens

| Route file | URL |
|---|---|
| `_store.index.tsx` | `/` |
| `_store.shop.tsx` | `/shop` |
| `_store.search.tsx` | `/search` |
| `_store.categories.tsx` | `/categories` |
| `_store.product.$.tsx` | `/product/...` |
| `_store.favorites.tsx` | `/favorites` |
| `_store.cart.tsx` | `/cart` |
| `_store.checkout.tsx` | `/checkout` |
| `_store.order-confirmation.$orderNo.tsx` | `/order-confirmation/:orderNo` |
| `_store.invoice.$orderNo.tsx` | `/invoice/:orderNo` |
| `_store.login.tsx` | `/login` |
| `_store.register.tsx` | `/register` |
| `_store.forgot-password.tsx` | `/forgot-password` |
| `_store.reset-password.tsx` | `/reset-password` |
| `_store.account.index.tsx` | `/account` |
| `_store.account.orders.$orderNo.tsx` | `/account/orders/:orderNo` |
| `_store.merchant.tsx` | `/merchant` |
| `_store.marketer.tsx` | `/marketer` |
| `_store.contact.tsx` | `/contact` |
| `_store.about.tsx` | `/about` |
| `_store.terms.tsx` | `/terms` |
| `_store.privacy.tsx` | `/privacy` |
| `_store.store-unavailable.tsx` | `/store-unavailable` |

### Admin screens

| Route file | URL |
|---|---|
| `admin/login.tsx` | `/admin/login` |
| `admin/index.tsx` | `/admin` |
| `admin/orders/index.tsx` | `/admin/orders` |
| `admin/orders/$orderNo.tsx` | `/admin/orders/:orderNo` |
| `admin/invoices/$orderNo.tsx` | `/admin/invoices/:orderNo` |
| `admin/products/index.tsx` | `/admin/products` |
| `admin/products/new.tsx` | `/admin/products/new` |
| `admin/products/$id.tsx` | `/admin/products/:id` |
| `admin/categories.tsx` | `/admin/categories` |
| `admin/customers/index.tsx` | `/admin/customers` |
| `admin/customers/$id.tsx` | redirects to `/admin/customers?customer=` |
| `admin/merchants/index.tsx` | `/admin/merchants` |
| `admin/marketers/index.tsx` | `/admin/marketers` |
| `admin/banners.tsx` | `/admin/banners` |
| `admin/appearance.tsx` | `/admin/appearance` |
| `admin/settings.tsx` | `/admin/settings` |
| `admin/security.tsx` | `/admin/security` |
| `admin/activity.tsx` | `/admin/activity` |

Other:

- `webhooks.agentmail.ts` handles `/webhooks/agentmail`
- Old `/admin/customers?application=` links redirect to `/admin/merchants?application=`

### Local-only state

These still live in the browser, not as first-class API resources:

- Cart, favorites, theme, and working hours in `fikra-proto-v1`
- Customer address book in the same local store; there is no addresses table or API
- Recent search queries
- Cached USD/SYP rate in `fikra-usd-syp-rate`
- Last 30 placed orders in `fikra-placed-orders-v1`
- Admin list filters in `fikra-admin-prefs:*`
- Light/dark mode keys `fikra-customer-mode` and `fikra-admin-mode`

Homepage banners and section flags come from `GET /api/v1/home`, not from localStorage as the source of truth.

### Leftover demo OTP UI

This is not a live API:

- `DEMO_OTP = "123456"` in `src/shared/lib/store-config.ts`
- Admin login can ask for that demo code when the local `twoStep` flag is on
- Admin security screens still mention the demo code

Customer and marketer login screens use email and password.

## Feature checklist

Status is against the live code, not the stale prototype docs.

### Auth and identity

- [x] Customer register, login, logout, session, `/me`
- [x] Admin and customer roles, protected admin routes
- [x] Marketer role and marketer login
- [x] Email and password auth
- [x] Password forgot and reset
- [x] Session token stored as a hash
- [x] Argon2 password hashes
- [ ] OTP challenges: removed from the live API; leftover demo UI only
- [ ] Separate customer and admin cookies
- [ ] App Bearer token mode

### Catalog and merchandising

- [x] Branding: store name, logo, WhatsApp number
- [x] Products: list, filter, search, featured, detail by id or slug, create, update, delete
- [x] Categories: public and admin list, save, delete, reorder
- [x] Tier visibility and pricing: `retail`, `half`, `wholesale`
- [x] Product colors, SKU, barcode
- [x] Media upload with magic-byte, size, and quota checks; list; delete with in-use protection
- [x] Home banners and homepage section flags from `GET /api/v1/home`
- [x] Live or stored exchange rate
- [ ] Bounded catalog pagination
- [ ] Public catalog cache headers

### Orders

- [x] Create order with product and price snapshot
- [x] Server recomputes totals
- [x] Customer order list and detail
- [x] Status flow: `new` to `confirmed` / `rejected` / `cancelled` / `completed`
- [x] Customer cancel only while `new`
- [x] Admin status update
- [x] WhatsApp order message to the store owner
- [x] Order PDF and WhatsApp PDF send
- [x] Printable invoice
- [x] Payment currency USD or SYP with stored rate
- [ ] Idempotency key on order create

### Customers, merchants, marketers

- [x] Customer profile
- [ ] Customer addresses on the server: the account screen stores them in localStorage
- [x] Order numbering
- [x] Tiers by phone or user id
- [x] Merchant applications: submit, status, list, reject, auto-approve on tier upgrade
- [x] Marketers: apply, login, code info, account, admin list/detail/edit, approve, reject, disable, defaults, commissions and payouts

### Admin operations

- [x] Dashboard
- [x] Notifications and unread summary
- [x] Activity log
- [x] Appearance, settings, security
- [x] Store paused / unavailable states

## Stale documents

These files do not describe the live system. Treat the code and this baseline as the inventory.

| File | Status |
|---|---|
| `fikra-store-frontend/README.md` | Updated to describe the live full-stack app, `@fikra/*` packages, and email/password auth |
| `fikra-store-frontend/roadmap.md` | Updated to reflect current completed milestones and remaining pre-Next.js work |
| `fikra-store-frontend/src/routes/README.md` | TanStack Start routing guide; accurate for the current app, stale after a later Next.js move |
| `fikra-store-backend/docs/features.md` | Useful inventory, written in Arabic; check route/name updates as features evolve |
| `fikra-store-frontend/AGENTS.md` | Check periodically for any old `demo OTP` wording; `DEMO_OTP` has been removed from code |
| `.cursor/skills/fikra-backend/SKILL.md` | Still mentions OTP in the skill description |
| `.cursor/skills/fikra-frontend/SKILL.md` | Correctly describes the current TanStack Start app; will be stale after the Next.js phase |
| `.cursor/skills/fikra-otp-login/SKILL.md` | Skill name still says OTP; the body already describes email login |
| `.agents/skills/*` copied from mvp-store | Talk about phone OTP, Next.js 16, and `store-backend` / `store-clients`, which are not this tree |
| `fikra-store-frontend/docs/store-features-and-pricing.md` | Pricing analysis of an older Store-UI snapshot, not the live rewrite inventory |

## Gaps against the rewrite target

These are recorded, not fixed, in Phase 0.

Backend and contract:

- **Done:** Hexagon ports in `src/application/ports.rs`, OpenAPI 3.0.3 export (`export_openapi`) and generated `@fikra/api-client`, bilingual error envelope (`messages.ar`/`messages.en`) with populated `field_errors` on validation helpers, `client_mode=token` Bearer auth, DB `SELECT 1` check in `/health` and `/api/health`, `Origin`/`Referer` check on mutating cookie requests, `limit`/`offset` pagination on products/orders/customers/marketers lists, and `Idempotency-Key` support on `POST /api/v1/orders`.
- **Remaining:**
  - `Store` port is wide (~70 methods) and can be split into domain-scoped traits
  - Axum is 0.7, not 0.8
  - One shared `session` cookie (no separate customer/admin cookies)
  - Media responses do not yet use the target `{ url, object_key }` contract everywhere

Frontend and clients:

- Web is one TanStack Start app, not Next.js storefront and admin apps
- No Tauri customer or admin app
- No keyring session storage
- No offline snapshot store or storage budgets
- No English dictionary or language switch in the live i18n package
- Target folders `backend/`, `apps/`, and shared `packages/` are not created
- Cart, favorites, and addresses remain local

Security and performance:

- Rate limits are process-local memory
- Public catalog responses are not given an explicit cache policy
- Performance numbers for API p50/p95, storefront LCP, Tauri first screen, and offline storage size have not been measured

## What Phase 0 did not change

- No backend or frontend rewrite
- No folder moves
- No Next.js or Tauri scaffolding
- No OTP provider or challenge table
- Stale README and roadmap files were listed here and left in place

## Next discussion

Phase 1, if approved later: hexagonal backend and API contract, still without OTP, and still without starting Next.js or Tauri until that phase is approved.
