## Context

NRD-487 made the header switch between its desktop menu and its menu button with a `rem` container query on `<header>` (`@container site-header (min-width: 42rem)`, nested in `@media (min-width: 768px)`, `src/components/Header.astro:287-301` on `origin/develop`). QA found on NRD-543 that at 200 % text in a 1344-1439 px window the desktop bar is shown but «Reservar» ends at x = 1440 px, outside the window and the bar.

Measured on 2026-12-13 on a develop build (headless Chrome, desktop bar forced visible, root at 100/125/150/200 % and browser font at 32 px): the bar needs a constant width in root `rem` at every text size and with both methods: **43.07rem below 1024 px** and **45.07rem from 1024 px**, where `lg:px-3.5` in `navLinkClass` (`Header.astro:45-46`) widens the four nav items by 0.5rem each. The site root is 17 px (`html { font-size: 106.25% }`, `src/layouts/Layout.astro:104`); the NRD-487 comment assumed 16 px and a 38.5rem need.

## Goals / Non-Goals

**Goals:** every header control inside the window and the bar at 125-200 % text by either method, from 768 px up; nothing changes at 100 % text.

**Non-Goals:** changing the bar's markup, padding or copy; changing the drawer; extending `scripts/reflow-sweep.mjs`.

## Decisions

### D1 One container threshold per viewport band

The show-desktop rules sit in two blocks with identical bodies: `@media (min-width: 768px) and (max-width: 1023.98px)` with `@container site-header (min-width: 42.5rem)`, and `@media (min-width: 1024px)` with `@container site-header (min-width: 46rem)`. The 1024 px edge is the Tailwind `lg` edge where the link padding grows, so each band has one constant need. One threshold for both bands cannot work: 46rem would hide the desktop menu at 100 % in a 768 px window.

### D2 `42.5rem` below 1024 px

It is at least the need minus the bar's end padding (43.07 - 0.75 = 42.32rem), so the last control ends inside the window and inside the bar's border box, and at most the content box of a 768 px window with a classic scrollbar at 100 % text (768 - 17 - 25.5 px = 725.5 px = 42.68rem at a 17 px root), so SCsite-header-2 still holds. Near the threshold the controls may use up to about 0.57rem of the bar's right padding.

### D3 `46rem` from 1024 px

It is above the 45.07rem need with almost 1rem of margin, so controls stay inside the bar's content box. At 100 % text the content box from 1024 px is at least 57.7rem, so nothing changes.

### D4 The need is pinned as measured constants in the test

`tests/header-text-zoom.test.js` keeps `NEED_BELOW_1024 = 43.07`, `NEED_FROM_1024 = 45.07` and `NAV_END_PADDING = 0.75`, citing this measurement, and asserts D2 and D3 against the thresholds read from the source; the real-browser sweep proves the result.

## Files

- `src/components/Header.astro` (app): replace the single `@media (min-width: 768px) { @container site-header (min-width: 42rem) { ... } }` with the two blocks of D1; rewrite the comment above it with the real measurement and update the scroll-lock comment ("near the switch thresholds").
- `tests/header-text-zoom.test.js` (app): read both blocks; assert the thresholds, the 768 px classic-scrollbar fit and the measured needs.

## Interfaces

None: CSS only, no props, no script change.

## Data

None.

## Test plan (TDD order)

1. `tests/header-text-zoom.test.js` first, RED on the current source:
   - SCsite-header-4: two container queries, `42.5rem` in the 768-1023.98 px media query and `46rem` in the 1024 px one; no `md:` display utilities; no new dependency.
   - SCsite-header-1, SCsite-header-3: both blocks hold the same three rules (list `flex`, bar CTA `inline-flex`, menu button `none`) and nothing outside does.
   - SCsite-header-2: read `106.25%` from `Layout.astro`; `42.5 * 17 <= 768 - 17 - 25.5`.
   - SCsite-header-3: `42.5 >= 43.07 - 0.75` and `46 >= 45.07`.
   - SCsite-header-5: the drawer booking label keeps wrapping (unchanged test).
2. Implement D1-D3, then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`.

## Real-browser / e2e checks

- `node scripts/reflow-sweep.mjs --header --widths 900,1000,1024,1280,1344,1400,1425,1440 --only /` exits 0, and the same with `--font browser`.
- In the browser, root font at 125, 150 and 175 % at 900, 1000, 1344 and 1440 px: logo, links and «Reservar» inside the window and the bar, or the menu button.
- At 100 % text at 768, 1024 and 1280 px the header looks as before (desktop menu and «Reservar»).

## ADRs

None new; relies on the NRD-487 container-query decision recorded in `site-header`.

## Risks / Trade-offs

- [Risk] The needs are measured constants; a change to the bar's links, logo or padding moves them. Mitigation: the test cites the measurement and the sweep re-checks in the browser.
- [Trade-off] Below 1024 px the threshold sits under the full need, so at the threshold controls may sit in the bar's right padding (D2); this keeps the 100 % layout of a 768 px window with a classic scrollbar.
- [Trade-off] At 200 % text the desktop bar returns only above about 1520-1620 px.
