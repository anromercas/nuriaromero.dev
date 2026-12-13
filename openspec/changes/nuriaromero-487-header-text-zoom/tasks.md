## 1. QA sweep header check

- [x] 1.1 [NRD-530 app] Add `--header` (rendered header controls and opened «Servicios» links against the viewport, default widths 768, 1024, 1280) and `--font root|browser` to `scripts/lib/reflow-sweep.mjs` and `scripts/reflow-sweep.mjs`; tests: `tests/reflow-sweep.test.js` first (RED) for SCreflow-sweep-6, SCreflow-sweep-7, AC4, AC1 (defaults of SCreflow-sweep-2 and SCreflow-sweep-5 updated), then show the sweep exits 1 on the unchanged header, `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`

## 2. Text-relative header switch

- [x] 2.1 [NRD-531 app] In `src/components/Header.astro`, show the desktop list and bar CTA and hide the menu button inside `@media (min-width: 768px)` + `@container site-header (min-width: 42rem)`, drop the `md:` display utilities from the switched elements, overlay and drawer, keep the drawer CTA label wrapping; tests: `tests/header-text-zoom.test.js` first (RED) for SCsite-header-1, SCsite-header-2, SCsite-header-3, SCsite-header-4, SCsite-header-5, AC1, AC2, AC3, AC4, AC5, update `tests/header-booking-cta.test.js`, then the full suite, `pnpm build`, `pnpm check:seo:dist`, sweep `--header` (both `--font`) exit 0

## 3. Drawer follows the switch

- [x] 3.1 [NRD-532 app] Replace the 768 px `matchMedia` close in `src/scripts/header-mobile-menu.js` with a `ResizeObserver` on `#mobile-menu-btn` re-attached on `astro:page-load`, moving focus to the logo link when it was inside the drawer; tests: `tests/header-text-zoom.test.js` cases first (RED) for SCsite-header-6, SCsite-header-7, SCsite-header-8, SCsite-header-9, AC5, AC6, then the full suite, `pnpm build`, `pnpm check:seo:dist`
