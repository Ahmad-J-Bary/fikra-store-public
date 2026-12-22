# Shared Frontend Packages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the live TanStack Start store use shared, framework-neutral packages so the same React screens and API contract can later run in Next.js and Tauri.

**Architecture:** Keep the current app and cookie login. Fill OpenAPI from live handlers, generate `@fikra/api-client`, put TanStack Query in `@fikra/query`, and replace TanStack router imports in `src/modules` with an app-shell navigation adapter.

**Tech Stack:** Rust OpenAPI export, `openapi-typescript`, React 19, TanStack Query 5, TanStack Start, pnpm workspace, Vitest, Cargo tests.

**Spec:** `docs/superpowers/specs/2026-12-22-shared-frontend-packages-design.md`

## Global Constraints

- Work only in `old-fikra-store`.
- Do not add OTP.
- Do not add a git remote.
- Do not kill whatever is already bound to ports 3000 or 8080.
- `packages/ui` must not import the router, `useApp`, or services.
- Do not print secrets, tokens, or passwords.
- Keep cookie login, current URLs, Arabic copy, and local-only cart, favorites, and addresses.
- Do not scaffold Next.js or Tauri.
- Do not change payload shapes, prices, roles, or order rules.
- Commit only if the owner asks. Skip plan commit steps unless asked.
- Local ports stay API `3010` and storefront `8090`.

## Review Focus

- A generated client whose success bodies are still generic `object` would compile and still hide contract drift. Pin Product, AuthResponse, Order, and HomePayload schema refs.
- Health currently returns text `OK`. An OpenAPI JSON health body would make the generated client parse the wrong type.
- Cookie web calls must keep `credentials: "include"`. A Bearer-only transport would sign the live store out.
- `src/modules` importing `@tanstack/react-router` would copy TanStack into the later Next.js move. Pin a source search that fails if any module still imports it.
- QueryClient must stay per SSR request. A module-level client would leak one customer's session into another request.

---

### Task 1: OpenAPI schemas match live JSON

**Files:**
- Modify: `fikra-store-backend/src/adapters/http/openapi.rs`
- Create: `fikra-store-backend/src/adapters/http/openapi_schemas.rs`
- Modify: `fikra-store-backend/src/adapters/http/mod.rs`
- Modify: `fikra-store-backend/tests/contract.rs`
- Modify: `fikra-store-backend/openapi/openapi.json`

**Interfaces:**
- Consumes: live handler DTOs (`ProductDto`, `AuthResponse`, `OrderDto`, `HomePayloadDto`, and the other JSON records already serialized by the API)
- Produces: `openapi_document()` whose success schemas `$ref` named components, and whose health responses are `text/plain`

- [ ] **Step 1: Write the failing contract tests**

Add to `fikra-store-backend/tests/contract.rs`:

```rust
#[test]
fn openapi_health_is_plain_text() {
    let document = openapi_document();
    assert_eq!(
        document["paths"]["/health"]["get"]["responses"]["200"]["content"]["text/plain"]["schema"]["type"],
        "string"
    );
}

#[test]
fn openapi_product_list_is_an_array_of_products() {
    let document = openapi_document();
    let schema = &document["paths"]["/api/v1/products"]["get"]["responses"]["200"]["content"]["application/json"]["schema"];
    assert_eq!(schema["type"], "array");
    assert_eq!(schema["items"]["$ref"], "#/components/schemas/Product");
    assert!(document["components"]["schemas"]["Product"]["properties"]["priceUsd"].is_object());
}

#[test]
fn openapi_login_returns_auth_response() {
    let document = openapi_document();
    assert_eq!(
        document["paths"]["/api/v1/auth/login"]["post"]["responses"]["200"]["content"]["application/json"]["schema"]["$ref"],
        "#/components/schemas/AuthResponse"
    );
    assert!(document["paths"]["/api/v1/auth/login"]["post"]["requestBody"].is_object());
}
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cargo test --test contract openapi_ -- --nocapture` in `fikra-store-backend`
Expected: FAIL because health is still JSON object and product/login schemas are generic objects

- [ ] **Step 3: Fill OpenAPI schemas from live handlers**

Add named schemas for every JSON body the current frontend uses. Keep field names identical to serde output (`priceUsd`, `fullName`, `customerDiscountPct`). Health stays text `OK`. Do not change handlers.

- [ ] **Step 4: Re-run contract tests and export**

Run: `cargo test --test contract -- --nocapture` then `cargo run --bin export_openapi`
Expected: PASS, and `openapi/openapi.json` contains `Product.priceUsd`

- [ ] **Step 5: Commit**

Skip unless the owner asks.

---

### Task 2: Generate `@fikra/api-client`

**Files:**
- Create: `fikra-store-frontend/packages/api-client/package.json`
- Create: `fikra-store-frontend/packages/api-client/src/schema.d.ts`
- Create: `fikra-store-frontend/packages/api-client/src/client.ts`
- Create: `fikra-store-frontend/packages/api-client/src/index.ts`
- Create: `fikra-store-frontend/scripts/generate-api-client.mjs`
- Modify: `fikra-store-frontend/package.json`
- Modify: `fikra-store-frontend/vite.config.ts`
- Modify: `fikra-store-frontend/vitest.config.ts`
- Test: `fikra-store-frontend/src/test/api-client.test.ts`

**Interfaces:**
- Consumes: `fikra-store-backend/openapi/openapi.json`, `@fikra/lib` `request`
- Produces: generated `paths`/`components` types; `configureApiClient({ getToken?: () => string | undefined })`; cookie `request` remains the default; optional Bearer header when `getToken` returns a value

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, expect, it } from "vitest";
import type { components } from "@fikra/api-client";

describe("generated API client", () => {
  it("types a product priceUsd field from OpenAPI", () => {
    const product = { priceUsd: 12 } as components["schemas"]["Product"];
    expect(product.priceUsd).toBe(12);
  });
});
```

Also add a test that `configureApiClient` exists and that the default transport still uses cookies. Cookie behavior can be asserted by reading `@fikra/lib` request source or by a fetch mock that records `credentials`.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test src/test/api-client.test.ts` in `fikra-store-frontend`
Expected: FAIL because `@fikra/api-client` does not exist

- [ ] **Step 3: Add the package and generate types**

Use `openapi-typescript`. Generate script name: `pnpm generate:api`. Keep `@fikra/lib` as the React-free transport. Do not generate a second hook layer.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm generate:api` then `pnpm test src/test/api-client.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

Skip unless the owner asks.

---

### Task 3: Services call the generated client

**Files:**
- Modify: `fikra-store-frontend/packages/services/package.json`
- Modify: `fikra-store-frontend/packages/services/src/*.ts`
- Modify: `fikra-store-frontend/packages/services/src/api-shared/*.ts`
- Test: `fikra-store-frontend/src/test/services-client.test.ts`

**Interfaces:**
- Consumes: `@fikra/api-client`
- Produces: existing `@fikra/services`, `@fikra/services/public`, and `@fikra/services/admin` exports with the same function names and UI transforms

- [ ] **Step 1: Write the failing test**

```ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("services transport", () => {
  it("does not import request from @fikra/lib", () => {
    const catalog = readFileSync("packages/services/src/catalog.ts", "utf8");
    expect(catalog).not.toMatch(/from "@fikra\/lib"/);
    expect(catalog).toMatch(/@fikra\/api-client/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test src/test/services-client.test.ts`
Expected: FAIL because catalog still imports `@fikra/lib`

- [ ] **Step 3: Point services at api-client**

Keep transforms (`toProduct`, `toOrder`, `toCategory`). Keep public/admin entry points. Cookie login stays the default.

- [ ] **Step 4: Run tests**

Run: `pnpm test src/test/services-client.test.ts` and `pnpm typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

Skip unless the owner asks.

---

### Task 4: Shared Query package

**Files:**
- Create: `fikra-store-frontend/packages/query/package.json`
- Create: `fikra-store-frontend/packages/query/src/keys.ts`
- Create: `fikra-store-frontend/packages/query/src/home.ts`
- Create: `fikra-store-frontend/packages/query/src/catalog.ts`
- Create: `fikra-store-frontend/packages/query/src/session.ts`
- Create: `fikra-store-frontend/packages/query/src/index.ts`
- Modify: `fikra-store-frontend/packages/hooks/src/use-home.ts`
- Modify: `fikra-store-frontend/src/routes/_store.index.tsx`
- Modify: `fikra-store-frontend/src/router.tsx`
- Modify: vite/vitest aliases and workspace consumers
- Test: `fikra-store-frontend/src/test/query-keys.test.ts`

**Interfaces:**
- Consumes: `@fikra/services`
- Produces: `queryKeys.home()`, `queryKeys.products(...)`, `queryKeys.session()`; `homeQueryOptions()`; `useHomeQuery()`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { queryKeys } from "@fikra/query";

describe("query keys", () => {
  it("keeps home and session caches separate", () => {
    expect(queryKeys.home()).toEqual(["home"]);
    expect(queryKeys.session()).toEqual(["session"]);
    expect(queryKeys.home()).not.toEqual(queryKeys.session());
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test src/test/query-keys.test.ts`
Expected: FAIL because `@fikra/query` does not exist

- [ ] **Step 3: Add the package and use it for home**

Keep one `QueryClient` per SSR request in `src/router.tsx`. Home loader fills the same cache `useHome` reads. Do not add new loading copy. Leave `useLive` polling as it is.

- [ ] **Step 4: Run tests**

Run: `pnpm test src/test/query-keys.test.ts` and `pnpm typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

Skip unless the owner asks.

---

### Task 5: Navigation adapter and module decoupling

**Files:**
- Create: `fikra-store-frontend/src/shared/navigation/app-link.tsx`
- Create: `fikra-store-frontend/src/shared/navigation/hooks.ts`
- Create: `fikra-store-frontend/src/shared/navigation/index.ts`
- Modify: every `fikra-store-frontend/src/modules/**` file that imports `@tanstack/react-router`
- Modify: `fikra-store-frontend/src/routes/_store.tsx`
- Modify: `fikra-store-frontend/src/modules/storefront/layout/StoreLayout.tsx`
- Modify: `fikra-store-frontend/src/shared/lib/app-state.tsx`
- Test: `fikra-store-frontend/src/test/module-router-imports.test.ts`

**Interfaces:**
- Consumes: TanStack router only inside `src/shared/navigation` and `src/routes`
- Produces: `AppLink({ href, className, children, ... })`, `useAppNavigate()`, `useAppLocation()` returning `{ pathname, search }`

- [ ] **Step 1: Write the failing test**

```ts
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe("module router imports", () => {
  it("keeps TanStack router out of src/modules", () => {
    const hits = walk("src/modules").filter((file) =>
      /\.(ts|tsx)$/.test(file) && readFileSync(file, "utf8").includes("@tanstack/react-router"),
    );
    expect(hits).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test src/test/module-router-imports.test.ts`
Expected: FAIL with the current module file list

- [ ] **Step 3: Add the adapter and replace module imports**

`AppLink` takes a path string such as `/product/some-slug` or `/shop?offers=true`. Visible URLs stay the same. `StoreLayout` receives `children`; the store route renders `<Outlet />`. Route files may keep TanStack Start.

- [ ] **Step 4: Run tests**

Run: `pnpm test src/test/module-router-imports.test.ts` and `pnpm typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

Skip unless the owner asks.

---

### Task 6: Phase verification

**Files:**
- Modify: none unless a check fails

- [ ] **Step 1: Backend checks**

Run in `fikra-store-backend`: `cargo fmt --all --check`, `cargo test --test contract`, `cargo run --bin export_openapi`
Expected: PASS / export writes schemas

- [ ] **Step 2: Frontend checks**

Run in `fikra-store-frontend`: `pnpm generate:api`, `pnpm typecheck`, `pnpm test`, `pnpm build`
Expected: PASS

- [ ] **Step 3: Import search**

Search `fikra-store-frontend/packages` and `fikra-store-frontend/src/modules` for `@tanstack/react-router`, `next/`, and `@tauri-apps`
Expected: no matches

- [ ] **Step 4: Live checks**

On ports 3010 and 8090: home, shop, product, cart, login, account, admin login, and one admin list still work with cookie sessions.
Expected: current screens still load; no OTP; no Next.js routes

## Self-review

- Spec goals map to Tasks 1–6.
- Query batch is home plus shared keys; catalog/session keys exist for later screens. `useLive` stays.
- `@fikra/lib` stays a separate React-free package.
- Generate command is `pnpm generate:api`.
- Commit steps are skipped unless the owner asks.
