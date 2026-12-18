---
name: shadcn-ui
description: Component engineering standards for Tailwind CSS v4 and shadcn/ui inside store-clients packages/ui and apps/*. Use whenever initializing shadcn/ui, adding or styling Atoms/Molecules/Organisms, wiring accessible dialogs/drawers/forms, or debugging Tailwind v4 @theme/@source issues across Next.js 16 and Vite/Tauri.
---

# shadcn/ui + Tailwind v4 (store-clients)

Build accessible, router-agnostic, RTL-ready shared components in `packages/ui` that compile identically in Next.js 16 (`apps/*-web`) and Vite/Tauri 2 (`apps/*-tauri`).

## Hard architectural rules in store-clients

1. **Zero framework lock-in inside `packages/ui`:**
   - Never import `next/link`, `next/image`, `next/navigation`, or `@tauri-apps/*` in `packages/ui`.
   - Accept navigation via props (`LinkComponent`, `onNavigate`) and render standard `<img>` with explicit aspect/sizes.
2. **React 19 RSC safety:**
   - Every interactive component or hook-using component in `packages/ui` must start with `"use client";` on line 1.
   - Keep `transpilePackages: ["@store/ui", "@store/validation", "@store/api-client"]` configured in each Next.js app's `next.config.ts`.
3. **Tailwind v4 token & `@source` wiring:**
   - Define semantic tokens in `packages/ui/src/tokens.css` using `@theme { ... }` (never hardcode hex colors inside components).
   - Ensure every app `globals.css` includes `@import "@store/ui/tokens.css";` and `@source "../../../../packages/ui/src";` so utility classes inside `packages/ui` are never purged.
4. **RTL & Accessibility defaults:**
   - Use CSS logical utilities only (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `border-s`) — never `ml-*`, `mr-*`, `left-*`, or `right-*` for directional layout.
   - Keep `focus-visible` outlines, visible Arabic `<label>` elements, `aria-invalid` / `aria-describedby` error wiring, keyboard Escape/focus-trap behavior (Radix primitives), and `min-h-11` (`44px`) touch targets on primary mobile controls.
   - Use `.numeric` (`tabular-nums`) for prices, quantities, OTP inputs, and order IDs.
5. **CLI note:** When initializing or adding shadcn primitives (`pnpm dlx shadcn@latest ...`), ensure generated files target `packages/ui/src/`, use semantic `@theme` tokens (not raw `hsl(...)` v3 vars unless mapped), and remain free of Next-only imports.
