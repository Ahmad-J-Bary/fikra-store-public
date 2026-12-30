# Admin mobile navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the admin hamburger drawer with a fixed mobile bottom bar of six tabs, move settings to a header gear with sign-out at the bottom of the settings page, add the combined join-requests page, and keep «زيارة المتجر» as a compact header button.

**Architecture:** One flat nav model (`admin-nav.ts`) feeds both the mobile bottom bar and the desktop sidebar. The admin shell drops the Sheet drawer. A new file route `/admin/join-requests` hosts two tabs built from the existing merchants and marketers screens, while old routes redirect to it with their search params kept.

**Tech Stack:** React 19, TanStack Start/Router, Tailwind CSS v4, shadcn/ui (Tabs, Dialog, Button, Separator), lucide-react, @tanstack/react-query, i18n dictionary in `packages/i18n`.

**Spec:** `docs/superpowers/specs/2026-12-29-admin-mobile-nav-design.md`

## Global Constraints

- Arabic UI strings only through `t(...)`. New keys: `admin.navJoinRequests`, `admin.joinTabMerchants`, `settings.signOutTitle`.
- Screens stay RTL; use logical classes (`ms-auto`, `inset-e-0`, `ps-`, `pe-`).
- Bottom bar is mobile only (`md:hidden`); desktop keeps the sidebar.
- Files with `// @ts-nocheck` that are rewritten (`admin-header.tsx`, `admin-frame.tsx`) drop the comment and use typed props.
- ESLint enforces prettier and rejects `any`; fix formatting with `pnpm exec eslint --fix <file>`.

## Review Focus

- `/admin/merchants?application=<id>` redirects to `/admin/join-requests?tab=merchants&application=<id>` and opens the same panel.
- `/admin/join-requests?tab=marketers&marketer=<id>` opens the marketer panel; switching tab drops the other record param.
- The bottom bar never covers the last row of a long table or the footer of a side panel on a phone.
- The settings gear shows the active style on `/admin/settings` and on any `/admin/settings/<section>`.
- The header fits at 320px: brand plus four controls (store, notifications, theme, settings) without wrapping.

---

### Task 1: Nav model, badge hook, and translation keys

**Files:**
- Create: `fikra-store-frontend/src/modules/admin/shell/admin-nav.ts`
- Create: `fikra-store-frontend/src/modules/admin/shell/use-admin-nav-badges.ts`
- Modify: `fikra-store-frontend/packages/i18n/src/adminShell.ts`
- Modify: `fikra-store-frontend/packages/i18n/src/adminSettings.ts`
- Test: `fikra-store-frontend/src/test/admin-nav.test.ts`

**Interfaces:**
- Produces:
  - `export type AdminNavKey = "home" | "orders" | "customers" | "joinRequests" | "categories" | "products"`
  - `export type AdminNavItem = { key: AdminNavKey; href: string; labelKey: string; Icon: LucideIcon; exact?: boolean; prefixes?: string[]; badge?: "orders" | "join" }`
  - `export const adminNavItems: AdminNavItem[]`
  - `export function isAdminNavActive(item: AdminNavItem, pathname: string): boolean`
  - `export function useAdminNavBadges(): { newOrders: number; pendingJoin: number }`

- [ ] **Step 1: Write the failing test** in `fikra-store-frontend/src/test/admin-nav.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { adminNavItems, isAdminNavActive } from "@/modules/admin/shell/admin-nav";

const item = (key: string) => adminNavItems.find((entry) => entry.key === key)!;

describe("admin navigation", () => {
  it("keeps home active only on /admin", () => {
    expect(isAdminNavActive(item("home"), "/admin")).toBe(true);
    expect(isAdminNavActive(item("home"), "/admin/orders")).toBe(false);
  });

  it("keeps orders active on an order page", () => {
    expect(isAdminNavActive(item("orders"), "/admin/orders/123")).toBe(true);
  });

  it("treats join requests, merchants, and marketers as one tab", () => {
    expect(isAdminNavActive(item("joinRequests"), "/admin/join-requests")).toBe(true);
    expect(isAdminNavActive(item("joinRequests"), "/admin/merchants")).toBe(true);
    expect(isAdminNavActive(item("joinRequests"), "/admin/marketers")).toBe(true);
  });

  it("does not mark products on another section", () => {
    expect(isAdminNavActive(item("products"), "/admin/categories")).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test and confirm it fails** with "Cannot find module".

Run: `cd fikra-store-frontend && pnpm exec vitest run src/test/admin-nav.test.ts`

- [ ] **Step 3: Create `admin-nav.ts`** with `adminNavItems` in this order and these values:

| key | href | labelKey | Icon | extra |
| --- | --- | --- | --- | --- |
| home | `/admin` | `admin.navHome` | `Home` | `exact: true` |
| orders | `/admin/orders` | `admin.navOrders` | `ShoppingBag` | `badge: "orders"` |
| customers | `/admin/customers` | `admin.navCustomers` | `Users` | |
| joinRequests | `/admin/join-requests` | `admin.navJoinRequests` | `UserPlus` | `prefixes: ["/admin/merchants", "/admin/marketers"]`, `badge: "join"` |
| categories | `/admin/categories` | `admin.navCategories` | `Tags` | |
| products | `/admin/products` | `admin.navProducts` | `Package` | |

`isAdminNavActive`: build `paths = [item.href, ...(item.prefixes ?? [])]`; return true when any path equals `pathname` (or, unless `exact`, `pathname` starts with `` `${path}/` ``).

- [ ] **Step 4: Create `use-admin-nav-badges.ts`**:

```ts
import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";

export function useAdminNavBadges() {
  const app = useApp();
  const newOrders = app.orders.filter((order) => order.status === "new").length;
  const pendingMerchants = app.merchantApplications.filter(
    (application) => application.status === "pending",
  ).length;
  const { data: pendingMarketers = 0 } = useQuery({
    queryKey: ["admin", "marketers-pending"],
    queryFn: async () =>
      (await api.adminMarketers()).filter((row) => row.status === "pending").length,
    staleTime: 60_000,
    retry: false,
    enabled: app.role === "admin",
  });
  return { newOrders, pendingJoin: pendingMerchants + pendingMarketers };
}
```

- [ ] **Step 5: Add the keys to i18n.**
  - `packages/i18n/src/adminShell.ts`, next to `admin.navMarketers`: `"admin.navJoinRequests": "طلبات الانضمام"`, `"admin.joinTabMerchants": "التجار"`.
  - `packages/i18n/src/adminSettings.ts`, next to `settings.title`: `"settings.signOutTitle": "تسجيل الخروج من لوحة الإدارة؟"`.

- [ ] **Step 6: Run the test and typecheck.**

Run: `cd fikra-store-frontend && pnpm exec vitest run src/test/admin-nav.test.ts && pnpm typecheck`
Expected: 4 tests pass, no type errors.

- [ ] **Step 7: Commit**

```bash
git add fikra-store-frontend/src/modules/admin/shell/admin-nav.ts fikra-store-frontend/src/modules/admin/shell/use-admin-nav-badges.ts fikra-store-frontend/src/test/admin-nav.test.ts fikra-store-frontend/packages/i18n/src/adminShell.ts fikra-store-frontend/packages/i18n/src/adminSettings.ts
git commit -m "add admin nav model, badge counts, and join-request labels"
```

---

### Task 2: Bottom bar and header replace the hamburger drawer

**Files:**
- Create: `fikra-store-frontend/src/modules/admin/shell/admin-bottom-nav.tsx`
- Modify: `fikra-store-frontend/src/modules/admin/AdminShell.tsx`
- Modify: `fikra-store-frontend/src/modules/admin/shell/admin-frame.tsx`
- Modify: `fikra-store-frontend/src/modules/admin/shell/admin-header.tsx`

**Interfaces:**
- Consumes: `adminNavItems`, `AdminNavItem`, `AdminNavKey`, `isAdminNavActive` from `./admin-nav`; `useAdminNavBadges` from `./use-admin-nav-badges`; `admin.navSettings`, `common.viewStore`, `storefrontUrl`.
- Produces:
  - `export function AdminBottomNav()` (no props).
  - `export function AdminHeader()` (no props).
  - `AdminFrame` props: `{ Sidebar: ComponentType<{ collapsed?: boolean }>; title: string; description?: string; action?: ReactNode; breadcrumb?: ReactNode; children: ReactNode; wide?: boolean; navCollapsed?: boolean; nowrapTitle?: boolean; backHref?: string; fill?: boolean }`.

- [ ] **Step 1: Create `admin-bottom-nav.tsx`**.
  - `"use client"` is not used in this repo; omit it.
  - Root: `<nav data-chrome aria-label={t("admin.area")} className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/92 shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.25)] backdrop-blur-xl md:hidden">`.
  - Inner: `<div className="mx-auto grid h-[calc(3.75rem+env(safe-area-inset-bottom))] max-w-lg grid-cols-6 px-1 pb-[env(safe-area-inset-bottom)]">`.
  - Map `adminNavItems`; active with `isAdminNavActive(item, pathname)` from `useAppLocation()`.
  - Count: `item.badge === "orders" ? newOrders : item.badge === "join" ? pendingJoin : 0` from `useAdminNavBadges()`.
  - Item `AppLink`: `href={item.href}`, `aria-current={active ? "page" : undefined}`, `aria-label={count > 0 ? \`${label} (${count})\` : label}`, classes `group relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] leading-none transition-colors duration-200`, active `font-black text-foreground`, else `font-bold text-muted-foreground hover:text-foreground`.
  - Icon pill: `<span className={cn("relative grid h-8 w-10 place-items-center rounded-full transition-colors duration-200", active ? "bg-primary text-primary-foreground shadow-sm" : "group-hover:bg-muted group-active:bg-muted")}>` with `<Icon className="size-[18px]" aria-hidden />`; count badge `<span className="ltr-iso absolute -top-1 inset-e-0 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[9px] font-black text-on-danger ring-2 ring-background">{count}</span>`.
  - Label: `<span className="line-clamp-2 max-w-full text-center leading-[1.15]">{label}</span>`.

- [ ] **Step 2: Rewrite `AdminShell.tsx` navigation.**
  - Remove `mobileNav` state, `navCollapsedByUser` state, `setNavCollapsedByUser`, `useAppNavigate`, and the `Sheet` wiring.
  - Delete the old `navGroups` array; keep a `sidebarGroups: { labelKey?: string; keys: AdminNavKey[] }[]` with `[{ keys: ["home"] }, { labelKey: "admin.groupSales", keys: ["orders", "customers", "joinRequests"] }, { labelKey: "admin.groupCatalog", keys: ["categories", "products"] }]`.
  - `NavRow` takes `{ item: AdminNavItem; active: boolean; collapsed: boolean; count: number }`. `active = isAdminNavActive(item, pathname)`. Show the count pill when `count > 0` (collapsed: the dot).
  - `Sidebar` takes `{ collapsed?: boolean }` only, reads `useApp()` and `useAppLocation()` and `useAdminNavBadges()`.
  - Render `<AdminHeader />` with no props, `<AdminFrame ... Sidebar={Sidebar} ... />` without `app`, `t`, `collapsed`, `mobileNav`, `setMobileNav`, `setNavCollapsedByUser`, and then `<AdminBottomNav />` inside the root div.
  - Drop unused imports (`useState`, `useAppNavigate`, icons no longer referenced directly).

- [ ] **Step 3: Rewrite `admin-frame.tsx` without the Sheet.**
  - Remove `// @ts-nocheck`; type the props as in the Interfaces block.
  - Keep local collapse state inside the frame: `const [collapsedByUser, setCollapsedByUser] = useState(false); const collapsed = collapsedByUser || Boolean(navCollapsed);` and `const { t } = useApp();`.
  - Keep the desktop `<aside data-chrome ...>` (hidden below md, `w-19` collapsed, `w-64` open) and its collapse button.
  - Delete the `<Sheet>` block and its imports (`Sheet*`, `BrandMark`, `storefrontUrl`, `DropdownMenu*`, `Button`, `StoreTheme`, `useAppNavigate`, `ExternalLink`, unused icons).
  - Change `<main>` classes to `w-full min-w-0 flex-1 px-2 pt-3 pb-[calc(4rem+env(safe-area-inset-bottom))] sm:px-3 md:pb-3` (keep `fill && "flex min-h-0 flex-col"`).

- [ ] **Step 4: Rewrite `admin-header.tsx`.**
  - Remove `// @ts-nocheck` and props; use `const app = useApp(); const { t } = app; const { pathname } = useAppLocation();`. Delete the hamburger button and the `Menu`, `LogOut` imports.
  - Keep the brand link, the notifications dropdown, and the theme toggle unchanged.
  - Remove the FK user dropdown and `navigate` usage.
  - Store link: `<a href={storefrontUrl("/")} target="_blank" rel="noreferrer" aria-label={t("common.viewStore")} title={t("common.viewStore")} className="grid size-10 place-items-center rounded-xl border bg-surface hover:bg-muted sm:inline-flex sm:w-auto sm:gap-1.5 sm:px-3">` with `<ExternalLink className="size-4" aria-hidden />` and `<span className="hidden text-xs font-bold sm:inline">{t("common.viewStore")}</span>`.
  - Settings link as the last control:
    ```tsx
    <AppLink
      href="/admin/settings"
      aria-label={t("admin.navSettings")}
      title={t("admin.navSettings")}
      aria-current={settingsActive ? "page" : undefined}
      className={cn(
        "grid size-10 place-items-center rounded-xl border bg-surface hover:bg-muted",
        settingsActive && "border-primary bg-accent text-accent-foreground",
      )}
    >
      <Settings className="size-5" aria-hidden />
    </AppLink>
    ```
    with `const settingsActive = pathname === "/admin/settings" || pathname.startsWith("/admin/settings/");`.
  - Cluster order in DOM: store, notifications, theme, settings.

- [ ] **Step 5: Check.**

Run: `cd fikra-store-frontend && pnpm --filter fikra-admin typecheck && pnpm exec eslint src/modules/admin/AdminShell.tsx src/modules/admin/shell/admin-frame.tsx src/modules/admin/shell/admin-bottom-nav.tsx src/modules/admin/shell/admin-header.tsx`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add fikra-store-frontend/src/modules/admin/AdminShell.tsx fikra-store-frontend/src/modules/admin/shell/admin-frame.tsx fikra-store-frontend/src/modules/admin/shell/admin-bottom-nav.tsx fikra-store-frontend/src/modules/admin/shell/admin-header.tsx
git commit -m "replace admin mobile drawer with a bottom bar and a header settings gear"
```

---

### Task 3: Join-requests page with tabs and legacy redirects

**Files:**
- Modify: `fikra-store-frontend/src/modules/admin/AdminPage.tsx`
- Create: `fikra-store-frontend/src/modules/admin/join-requests/join-request-tabs.tsx`
- Create: `fikra-store-frontend/src/modules/admin/join-requests/merchants-screen.tsx`
- Create: `fikra-store-frontend/src/modules/admin/join-requests/marketers-screen.tsx`
- Create: `fikra-store-frontend/apps/admin/src/routes/admin/join-requests.tsx`
- Modify: `fikra-store-frontend/apps/admin/src/routes/admin/merchants/index.tsx`
- Modify: `fikra-store-frontend/apps/admin/src/routes/admin/marketers/index.tsx`
- Regenerated: `fikra-store-frontend/apps/admin/src/routeTree.gen.ts`

**Interfaces:**
- `AdminPage` gains `headerTabs?: ReactNode`, rendered in a `<div className="mb-3">` between the title row and the toolbar row.
- `export type JoinRequestTab = "merchants" | "marketers"`.
- `export function JoinRequestTabs({ tab }: { tab: JoinRequestTab })`.
- `export function MerchantsScreen({ tabs }: { tabs?: ReactNode })`.
- `export function MarketersScreen({ tabs }: { tabs?: ReactNode })`.
- `Route` for `/admin/join-requests` validates `{ tab: JoinRequestTab; application?: string; marketer?: string }` (tab defaults to `"merchants"`).

- [ ] **Step 1: Add `headerTabs` to `AdminPage.tsx`.** Destructure it from props, type it `headerTabs?: ReactNode`, and render `{headerTabs ? <div className="mb-3">{headerTabs}</div> : null}` right before the toolbar row inside `<AdminShell>`.

- [ ] **Step 2: Create `join-request-tabs.tsx`.**

```tsx
import { useApp } from "@/shared/lib/app-state";
import { useAppNavigate } from "@/shared/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";

export type JoinRequestTab = "merchants" | "marketers";

export function JoinRequestTabs({ tab }: { tab: JoinRequestTab }) {
  const { t } = useApp();
  const navigate = useAppNavigate();
  return (
    <Tabs value={tab} onValueChange={(value) => navigate(`/admin/join-requests?tab=${value}`)}>
      <TabsList className="grid h-11 w-full grid-cols-2 rounded-2xl bg-surface-muted p-1">
        <TabsTrigger value="merchants" className="rounded-xl text-sm font-bold">
          {t("admin.joinTabMerchants")}
        </TabsTrigger>
        <TabsTrigger value="marketers" className="rounded-xl text-sm font-bold">
          {t("admin.navMarketers")}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
```

- [ ] **Step 3: Create `merchants-screen.tsx`.** Move the component body of the current `MerchantsPage` (from `apps/admin/src/routes/admin/merchants/index.tsx`) with these changes only:
  - Signature `export function MerchantsScreen({ tabs }: { tabs?: ReactNode })`.
  - Replace `Route.useSearch()` with `new URLSearchParams(useAppLocation().search).get("application") ?? undefined`.
  - Replace `Route.useNavigate()` with `const navigate = useAppNavigate();`.
  - `openApplication(id)` → `navigate(\`/admin/join-requests?tab=merchants&application=${encodeURIComponent(id)}\`)`; `closePanel()` → `navigate("/admin/join-requests?tab=merchants")`.
  - `AdminPage title={t("admin.navJoinRequests")}` and pass `headerTabs={tabs}`.
  - Keep the status filter, search, `RecordWorkspace`, panel, reject dialog, and `navCollapsed={panelOpen}` unchanged.

- [ ] **Step 4: Create `marketers-screen.tsx`.** Move the component body of the current `MarketersPage` similarly:
  - Signature `export function MarketersScreen({ tabs }: { tabs?: ReactNode })`.
  - Selected id from `new URLSearchParams(useAppLocation().search).get("marketer") ?? undefined`.
  - Navigation with `useAppNavigate()`: open/edit → `/admin/join-requests?tab=marketers&marketer=${encodeURIComponent(id)}`, close → `/admin/join-requests?tab=marketers`.
  - `AdminPage title={t("admin.navJoinRequests")}` and `headerTabs={tabs}`.
  - Keep the API load, filters, table, panel, confirm dialog, and `navCollapsed={panelOpen}` unchanged.

- [ ] **Step 5: Create `apps/admin/src/routes/admin/join-requests.tsx`.**

```tsx
import { createFileRoute } from "@tanstack/react-router";
import { JoinRequestTabs, type JoinRequestTab } from "@/modules/admin/join-requests/join-request-tabs";
import { MarketersScreen } from "@/modules/admin/join-requests/marketers-screen";
import { MerchantsScreen } from "@/modules/admin/join-requests/merchants-screen";

type JoinRequestsSearch = {
  tab: JoinRequestTab;
  application?: string;
  marketer?: string;
};

export const Route = createFileRoute("/admin/join-requests")({
  validateSearch: (search: Record<string, unknown>): JoinRequestsSearch => {
    const tab: JoinRequestTab = search["tab"] === "marketers" ? "marketers" : "merchants";
    const application = search["application"];
    const marketer = search["marketer"];
    return {
      tab,
      ...(typeof application === "string" && application ? { application } : {}),
      ...(typeof marketer === "string" && marketer ? { marketer } : {}),
    };
  },
  head: () => ({ meta: [{ title: "طلبات الانضمام | إدارة المتجر" }] }),
  component: JoinRequestsPage,
});

function JoinRequestsPage() {
  const { tab } = Route.useSearch();
  const tabs = <JoinRequestTabs tab={tab} />;
  return tab === "marketers" ? <MarketersScreen tabs={tabs} /> : <MerchantsScreen tabs={tabs} />;
}
```

- [ ] **Step 6: Turn the old routes into redirects.**

`apps/admin/src/routes/admin/merchants/index.tsx`:

```tsx
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/merchants/")({
  validateSearch: (search: Record<string, unknown>): { application?: string } => {
    const application = search["application"];
    return typeof application === "string" && application ? { application } : {};
  },
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/admin/join-requests",
      search: {
        tab: "merchants" as const,
        ...(search.application ? { application: search.application } : {}),
      },
    });
  },
});
```

`apps/admin/src/routes/admin/marketers/index.tsx`: same pattern with `"/admin/marketers/"`, `validateSearch` returning `{ marketer?: string }`, and redirect search `{ tab: "marketers" as const, ...(search.marketer ? { marketer: search.marketer } : {}) }`.

- [ ] **Step 7: Regenerate the route tree and typecheck.**

Run: `cd fikra-store-frontend && pnpm --filter fikra-admin build && pnpm typecheck`
Expected: build succeeds and `apps/admin/src/routeTree.gen.ts` contains `/admin/join-requests`.

- [ ] **Step 8: Commit**

```bash
git add fikra-store-frontend/src/modules/admin/AdminPage.tsx fikra-store-frontend/src/modules/admin/join-requests fikra-store-frontend/apps/admin/src/routes/admin/join-requests.tsx fikra-store-frontend/apps/admin/src/routes/admin/merchants/index.tsx fikra-store-frontend/apps/admin/src/routes/admin/marketers/index.tsx fikra-store-frontend/apps/admin/src/routeTree.gen.ts
git commit -m "combine merchant and marketer requests in one tabbed admin page"
```

---

### Task 4: Sign-out at the bottom of the settings page

**Files:**
- Modify: `fikra-store-frontend/apps/admin/src/routes/admin/settings/index.tsx`

**Interfaces:**
- Consumes: `ConfirmDialog` from `@/shared/kit` (`open, onOpenChange, title, body, confirmLabel, onConfirm, destructive`), `Button` variant `destructive`, `Separator`, `useAppNavigate`, `useApp().signOut`.

- [ ] **Step 1: Update the settings index page.**
  - Add state `const [signOutOpen, setSignOutOpen] = useState(false);`.
  - After the section `<nav>` inside `<AdminPage>`:
    ```tsx
    <Separator className="my-5" />
    <Button
      variant="destructive"
      className="h-12 w-full rounded-2xl text-sm font-extrabold"
      onClick={() => setSignOutOpen(true)}
    >
      <LogOut className="size-4" aria-hidden />
      {t("common.signOut")}
    </Button>
    <ConfirmDialog
      open={signOutOpen}
      onOpenChange={setSignOutOpen}
      title={t("settings.signOutTitle")}
      body={t("account.signOutBody")}
      confirmLabel={t("common.signOut")}
      destructive
      onConfirm={() => {
        app.signOut();
        navigate("/admin/login");
      }}
    />
    ```
  - Keep the 14 section links unchanged; do not add «زيارة المتجر» here.

- [ ] **Step 2: Check.**

Run: `cd fikra-store-frontend && pnpm --filter fikra-admin typecheck && pnpm exec eslint apps/admin/src/routes/admin/settings/index.tsx`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add fikra-store-frontend/apps/admin/src/routes/admin/settings/index.tsx
git commit -m "add confirmed sign-out at the bottom of admin settings"
```

---

### Task 5: Final checks

**Files:** all files from Tasks 1 to 4.

- [ ] **Step 1: Run the focused test, typecheck, lint, and admin build.**

```bash
cd fikra-store-frontend
pnpm exec vitest run src/test/admin-nav.test.ts
pnpm exec eslint src/modules/admin/AdminShell.tsx src/modules/admin/AdminPage.tsx src/modules/admin/shell/admin-header.tsx src/modules/admin/shell/admin-frame.tsx src/modules/admin/shell/admin-bottom-nav.tsx src/modules/admin/shell/admin-nav.ts src/modules/admin/shell/use-admin-nav-badges.ts src/modules/admin/join-requests/join-request-tabs.tsx src/modules/admin/join-requests/merchants-screen.tsx src/modules/admin/join-requests/marketers-screen.tsx apps/admin/src/routes/admin/join-requests.tsx apps/admin/src/routes/admin/merchants/index.tsx apps/admin/src/routes/admin/marketers/index.tsx apps/admin/src/routes/admin/settings/index.tsx packages/i18n/src/adminShell.ts packages/i18n/src/adminSettings.ts src/test/admin-nav.test.ts
pnpm typecheck
pnpm --filter fikra-admin build
```

Expected: all exit 0.

- [ ] **Step 2: Browser check (manual).** Run the admin dev server and check at a phone width (360px) and desktop width:
  - No hamburger; bottom bar shows six tabs with badges on الطلبات and طلبات الانضمام; home/orders/products highlighting follows the path.
  - `/admin/merchants` lands on طلبات الانضمام with «التجار» active; `/admin/marketers` lands with «المسوقون» active.
  - Header gear opens settings and shows the active style on sub-pages; store button opens the storefront in a new tab.
  - Settings page bottom has the red sign-out button; confirm dialog signs out to `/admin/login`.
  - The bottom bar does not cover the last table row or panel footer.
