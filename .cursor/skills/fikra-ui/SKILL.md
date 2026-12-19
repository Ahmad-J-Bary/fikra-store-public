---
name: fikra-ui
description: Build or restyle Fikra Store interface components. Use when editing packages/ui, Atomic Design layers, RTL layout, Tailwind @source, or presentational storefront and admin UI that must stay free of the router.
---

# Fikra UI

`packages/ui` is presentational. Components receive copy, prices, and events as props.

## Layers

- `atoms`: buttons, inputs, badges, skeleton
- `molecules`: search field, silent product chrome, price block
- `organisms`: navigation chrome, tables, forms. Pass links as props or a link component
- `templates`: page frames with `children` and no store state

## Hard limits

- Do not import `@tanstack/react-router`, `useApp()`, or `@fikra/services` inside `packages/ui`.
- Do not import `next/*` or `@tauri-apps/*`.
- Keep connected screens such as `ProductCard`, `HeroCarousel`, and `AdminShell` in `src/modules`. The visual piece lives in `packages/ui/src/components`. Do not recreate `src/widgets`.
- UI components receive Arabic strings as props. Do not bake the store dictionary into a button.

## RTL and Tailwind

The store is Arabic and `dir="rtl"`. Prefer logical spacing. Tailwind v4 uses `src/styles.css` with `@source "../packages/ui/src"`. New UI files must stay under that path or their classes will be dropped.
