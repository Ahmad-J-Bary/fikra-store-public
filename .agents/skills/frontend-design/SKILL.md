---
name: frontend-design
description: Project-local visual design direction and Unslop quality gate for mvp-store storefronts and admin panels. Use whenever designing or building pages, layouts, visual tokens, product cards, checkout flows, or admin dashboards in store-clients, pairing with ui-ux-pro-max and 03-design-system-and-unslop.md.
---

# Frontend Design (Unslop + RTL Storefront)

Build calm, fast, human-crafted Arabic-first commerce and admin interfaces in `store-clients` without generic AI-template clutter.

## Authoritative project references

- Primary governance: `store-clients/docs/03-design-system-and-unslop.md`
- Visual target (DR-006): `store-clients/docs/designs/DESIGN-BRIEF-SYRIAN-GLASS.md`
- Sitemap & routes: `store-clients/docs/designs/SITEMAP.md`
- Design tokens: `store-clients/packages/ui/src/tokens.css`
- Global reference skill (when available): `C:\Users\ahmad\.claude\plugins\marketplaces\claude-plugins-official\plugins\frontend-design\skills\frontend-design\SKILL.md`

## Mandatory Unslop rules

1. **Reject AI slop patterns:** Never add purple/neon gradients, glowing borders, heavy glassmorphism (full-page blur, text on a weak frost, or stacked blurs), Claymorphism, Neumorphism, or Material 3 as a product theme, emoji icons in UI labels, repetitive identical card grids without hierarchy, random soft shadows, or decorative animations that slow interaction. Restrained glass is only the `glass-0` through `glass-3` scale in `DESIGN-BRIEF-SYRIAN-GLASS.md`. Prices, inputs, and long copy stay on solid `glass-0`.
2. **Creative direction (5-line anchor):** Same wording as the Syrian Glass brief.
   - **Product:** A Syrian-identity storefront that stays fast to shop, and a quiet admin that stays easy to scan.
   - **Character:** Forest, wheat, and umber. Frosted chrome only where it helps navigation. The product image, price, and availability come before decoration.
   - **World:** An Arabic-first shop. Glass sits over a wheat and forest ground. The receipt and the form stay solid and readable.
   - **Moments:** A product card with an honest availability badge, then cart, OTP, confirmation, and WhatsApp.
   - **Signature detail:** Numbered order timeline. The interface labels stay Arabic: `جديد` (new) -> `مؤكد` (confirmed) -> `مكتمل` (completed). Prices and order numbers use `tabular-nums`. Borders stay a crisp `1px`. Glass never sits under the price.
3. **Nine ordered polish passes (never skip order):**
   `1. Spacing -> 2. Color -> 3. Icons -> 4. Copy -> 5. Type -> 6. Layout -> 7. Details -> 8. Visuals -> 9. Motion`
4. **Arabic & RTL discipline:** Default `dir="rtl"`, logical CSS only (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start`, `end`), `tabular-nums` for all prices/quantities/order numbers. Until `tokens.css` is rewritten, the DR-006 colors are the ones in the Syrian Glass brief. The theme-picker hex values, including `sc` `#00356b`, are not that palette.
5. **Contrast & targets:** Minimum `4.5:1` text contrast (WCAG AA) and `>= 44x44px` interactive touch targets on mobile.
