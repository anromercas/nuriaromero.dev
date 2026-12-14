## Context

NRD-543 left the header switch (`src/components/Header.astro:283-324` on `origin/develop`) as two blocks with identical bodies: `@media (min-width: 768px) and (max-width: 1023.98px)` with `@container site-header (min-width: 42.5rem)` (`:294-295`), and `@media (min-width: 1024px)` with `@container site-header (min-width: 46rem)` (`:310-311`). The `<header>` is the container and carries `px-3` at every width (`:49`). The nav bar inside it is centered, `max-w-full`, and needs 43.07rem below 1024 px and 45.07rem from 1024 px (measured on 2026-12-13, constants in `tests/header-text-zoom.test.js:129-131`). The site root is 17 px (`html { font-size: 106.25% }`, `src/layouts/Layout.astro`).

Three findings of NRD-543 make NRD-555:

1. The media bands leave the open interval (1023.98, 1024) px uncovered. Browser zoom produces fractional CSS viewport widths, and there neither block applies, so the menu button shows at 100 % text.
2. `42.5rem` is under the 43.07rem need: at the threshold the bar is clamped to the content box and its controls use up to 0.57rem of its 0.75rem end padding.
3. The header's 25.5 px of side padding leaves a 768 px window with a 20 px classic scrollbar a content box of 768 - 20 - 25.5 = 722.5 px = 42.5rem: the desktop menu shows only by equality, and AC3's stricter fit (2.) cannot be had by raising the threshold alone.

## Goals / Non-Goals

**Goals:** no viewport width from 768 px falls between bands; the 768 px window with a 20 px classic scrollbar shows the desktop menu at 100 % text; a shown bar never uses its own padding from 768 to 1439 px at 100-200 % text; at 100 % text at 375, 768, 1024 and 1280 px nothing changes.

**Non-Goals:** changing the bar's markup, links, copy or padding; changing the `46rem` desktop threshold or the drawer; retiring the hand-copied measurements (NRD-588); extending `scripts/reflow-sweep.mjs`.

## Decisions

### D1 Gap-free bands with media query range syntax

The tablet band becomes `@media (width >= 768px) and (width < 1024px)`; the desktop band stays `@media (min-width: 1024px)`, which is `width >= 1024px`. `width < 1024px` is the exact complement, so every width, fractional or not, is in one band. Tailwind's `lg:` (used by `lg:px-3.5` on the links and `lg:px-3` in D3) is also `min-width: 1024px`, so the link padding and the band change at the same point. Range syntax needs Chrome 104, Safari 16.4 or Firefox 63, all older than the container query support the switch already depends on.

### D2 Tablet threshold `43.1rem`

The threshold is at or above the 43.07rem bar need, so whenever the desktop menu shows, the bar has its natural width and every control ends inside its content box (AC3). The old rule `threshold >= need - end padding` goes away. At 200 % text 43.1rem is about 1465 px, beyond the band, so the tablet band shows the menu button at 200 % as before.

### D3 Tablet header padding `0.25rem`

The `<header>` class becomes `px-3 md:px-1 lg:px-3`: 4.25 px per side from 768 to 1023 px, 12.75 px elsewhere. A 768 px window with a 20 px classic scrollbar then has 768 - 20 - 8.5 = 739.5 px = 43.5rem of content box, above 43.1rem, with room for a scrollbar up to about 26 px (AC2). The header padding only caps the bar's maximum width: the bar is centered in a full-width header, so whenever the bar fits (every case where the desktop menu now shows), its position is the same with any padding (AC4). At 375 px (`px-3`) and from 1024 px (`lg:px-3`) the class is unchanged. Changing the threshold alone cannot satisfy AC2 and AC3 at once: AC3 needs at least 43.07rem, and the 20 px scrollbar case had only 42.5rem.

### D4 New scenarios in their own test file

The updated SCsite-header-1 to SCsite-header-5 assertions stay in `tests/header-text-zoom.test.js`, where those ids already live (NRD-543). The new SCsite-header-6 to SCsite-header-8 go in a new `tests/header-zoom-gap.test.js`, as NRD-588's refinement asks, so the hand-copied measurements NRD-588 later retires are easy to find and the drawer tests (which carry the NRD-487 ids SCsite-header-6 to SCsite-header-9) are not touched.

## Files

- `src/components/Header.astro` (app):
  - `<header>` class `px-3` to `px-3 md:px-1 lg:px-3` (D3).
  - Tablet `@media` to `(width >= 768px) and (width < 1024px)` (D1) and its `@container site-header (min-width: 42.5rem)` to `43.1rem` (D2).
  - Rewrite the comment above `.site-header` (`:267-281`) with the new arithmetic: needs 43.07 and 45.07rem, tablet padding 0.25rem, 768 px with a 20 px scrollbar = 43.5rem, gap-free bands.
- `tests/header-text-zoom.test.js` (app):
  - `BANDS.tablet` matches the new media query.
  - SCsite-header-4 expects `43.1` and its test title names the new bands.
  - SCsite-header-2 uses the tablet padding (8.5 px) read from the class.
  - SCsite-header-3 asserts `tablet.threshold >= NEED_BELOW_1024`, and `NAV_END_PADDING` is removed.
- `tests/header-zoom-gap.test.js` (app, new): SCsite-header-6, SCsite-header-7, SCsite-header-8 and the AC4 class guard.

## Interfaces

None: CSS and a utility class only, no props, no script change.

## Data

None.

## Test plan (TDD order)

1. `tests/header-zoom-gap.test.js` (new), RED on the current source:
   - SCsite-header-6 AC1: the style block has `@media (width >= 768px) and (width < 1024px)` and `@media (min-width: 1024px)`, and no `1023.98` remains in `Header.astro`. A numeric check parses both bands and asserts the upper bound of one (exclusive) equals the lower bound of the other (inclusive).
   - SCsite-header-7 AC2: read `106.25%` from `Layout.astro` and the `md:px-1` utility from the `<header>` class; assert `tablet.threshold * 17 <= 768 - 20 - 2 * 4.25`.
   - SCsite-header-8 AC3: `tablet.threshold >= 43.07` and `desktop.threshold >= 45.07` (the measured needs, named as constants citing the 2026-12-13 measurement).
   - AC4: the `<header>` class keeps `px-3` and `lg:px-3`, so 375 px and 1024 px and wider keep their padding.
2. `tests/header-text-zoom.test.js` updated, RED until the source changes: SCsite-header-1, SCsite-header-3 and SCsite-header-5 follow the new `BANDS.tablet`. SCsite-header-4 expects `43.1`, SCsite-header-2 uses 8.5 px, and SCsite-header-3 uses the full need.
3. Implement D1-D3, run `pnpm format` on the three files, then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`.

## Real-browser / e2e checks

- `node scripts/reflow-sweep.mjs --header --widths 768,900,1024,1280 --only /` exits 0, and the same with `--font browser`.
- DevTools, 100 % text: viewport 1023.5 px (zoom, or device emulation at a fractional width) shows the desktop menu, as at 1024 px (SCsite-header-6).
- 768 px window with a 20 px classic scrollbar, emulated as a 748 px content width with the page scroll present, shows the desktop menu (SCsite-header-7).
- Root font at 100, 125, 150, 175 and 200 % at 768, 900, 1023, 1024, 1280 and 1439 px: when the desktop menu shows, the right edge of «Reservar» is at least 0.75rem left of the bar's right border edge, or the menu button shows (SCsite-header-8).
- 100 % text at 375, 768, 1024 and 1280 px: screenshots of the header match the `origin/develop` build (SCsite-header-2).

## ADRs

None new; relies on the container-query switch recorded in `site-header` (NRD-487, NRD-543).

## Risks / Trade-offs

- [Risk] The 43.07 and 45.07rem needs are hand-copied measurements; a change to the bar's links, logo or padding moves them. Mitigation: NRD-588 (blocked by this bug) retires them in favour of the CI reflow measurement.
- [Risk] `story-trace.mjs` will see SCsite-header-6 to SCsite-header-8 also in the drawer tests of `tests/header-text-zoom.test.js` (NRD-487 ids), a false claim. Reviewers open `tests/header-zoom-gap.test.js` for those ids.
- [Trade-off] From 768 to 1023 px a window that only just fits the bar puts its rounded edge about 4 px from the window edge instead of about 13 px. This happens only near the threshold, never at 100 % text in a window without a classic scrollbar.
- [Risk] A CSS minifier that rewrites range syntax could change the built media query; the unit tests read the source, so the browser checks above are the proof on the build.

## UI spec

### Site header (`src/components/Header.astro`)

1. **Screens and layout**: no new view or region. The fixed header keeps its single centered pill (`nav`, `rounded-full`, `bg-gray-800/90`, scroll-driven `ring-1 ring-white/10` and `backdrop-blur`). Contents and order are unchanged: logo link, `.header-desktop-nav` links with the Servicios panel, `.header-bar-cta` («Reservar»), `#mobile-menu-btn`. Only which of the two states shows, and the header's side inset from 768 to 1023 px, change.
2. **Hierarchy**: unchanged. «Reservar» (`BookingButton`, the site-wide blue pill) stays the single filled control and the last item of the bar. The rule this change pins: whenever the desktop menu shows, «Reservar» is shown whole, with the pill's full 0.75rem end padding to its right (AC3). There is no third, squeezed state: the bar is either at its natural width with every control inside its content box, or the menu button shows.
3. **States**: two states per band, chosen only by the header's container width:
   - Desktop menu: 768-1023 px band when the header content box is at least `43.1rem`; from 1024 px when it is at least `46rem`.
   - Menu button (drawer): below those thresholds, at 375 px, and at 200 % text in the tablet band.
   - Every viewport width from 768 px, fractional ones from browser zoom included, belongs to exactly one band (AC1): 1023.5 px renders as 1024 px does. Loading, empty, error, disabled: n/a (static markup).
4. **Copy**: n/a. No string is added or changed.
5. **Design system reuse**: Tailwind spacing scale only: `<header>` `px-3 md:px-1 lg:px-3` (0.75rem, 0.25rem, 0.75rem at the 17 px root). Tailwind's `md` (768 px) and `lg` (1024 px) breakpoints, which match DESIGN.md's breakpoints and the switch's media bands. No new token, color, radius or component. The pill's own `px-3` and the links' `lg:px-3.5` stay as they are.
6. **Responsive**:
   - 320-767 px: unchanged (`px-3`, menu button).
   - 768-1023 px: header inset 0.25rem per side. With overlay scrollbars at 100 % text the pill has its natural width and is centered, so it sits where it sits on `origin/develop` (AC4). A 768 px window with a classic scrollbar up to about 26 px shows the desktop menu (AC2).
   - 1024 px and up: unchanged (`lg:px-3`, `46rem` threshold).
   - Edge inset: from 768 to 1023 px, the pill is centered at its natural width (43.07rem, about 732 px), so its rounded end sits (window content width - 732) / 2 from each window edge. That is under the old 12.75 px only for about 741 to 758 px of window content (classic scrollbars or zoomed windows at 768 px and just above), with a minimum of about 4.5 px at the `43.1rem` threshold; at 768 px without a classic scrollbar it is about 18 px, as today. **This is acceptable under DESIGN.md.** DESIGN.md sets no inset for the header (the Header is listed under Known Drift as an old-world shared piece; the 1rem side padding it pins is `main`'s, which the fixed header never followed: it already used 0.75rem). The pill is fully round, so the 4.5 px minimum is the gap at one point of its curve, and its controls keep the 0.75rem end padding (AC3). The alternative in that window range is the menu button, which hides the desktop links the visitor's window can hold. Assumption: the owner accepts the near-edge pill in that narrow range; the design's Trade-off states it and no AC asks for a minimum window inset.
7. **Interactions**: unchanged. The switch is pure CSS; no transition is added when the window crosses a threshold (the state flips at once, as today). The drawer-open `scrollbar-gutter: stable` rule (`:global(html.overflow-hidden)`) stays, so opening the drawer near `43.1rem` does not flip the header to the desktop menu.
8. **Accessibility hand-off**: focus order and accessible names unchanged. With the pill about 4.5 px from the edge, the focus ring of «Reservar» still sits inside the pill's 0.75rem end padding, so nothing clips it at the window edge; the header must not gain `overflow: hidden`. At 200 % text the tablet band keeps the menu button (`43.1rem` is about 1465 px, beyond the band).
9. **GEO-ready content**: n/a (no content change).
