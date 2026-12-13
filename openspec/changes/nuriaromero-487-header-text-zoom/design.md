## Context

Story [NRD-487](https://nuriaromerodev.atlassian.net/browse/NRD-487), M1 (epic NRD-2), NRD Sprint 34, branch `feat/NRD-487-header-text-zoom` cut from `develop` (6a7f2fa). Follow-up of NRD-451 / NRD-479 (PR 220), which made the header centre safely so it overflows only to the right.

Code as it stands (`develop` 6a7f2fa):

- `src/components/Header.astro:49`: `<header class="fixed top-0 z-10 flex ... w-full ... px-3">`; `:50` `<nav ... min-w-0 max-w-full ...>`; `:51` logo link `min-w-0 shrink md:shrink-0`; `:60` desktop list `<ul class="hidden md:flex items-center">`; `:127-131` bar CTA `BookingButton class="hidden md:inline-flex ml-2 shrink-0 whitespace-nowrap" label="Reservar"`; `:133-143` `#mobile-menu-btn` with `md:hidden ... flex`; `:147-151` `#mobile-menu-overlay` with `md:hidden`; `:153-159` `#mobile-menu` drawer with `flex ... md:hidden`. Nav link padding `px-2.5 lg:px-3.5` (`:45-46`).
- The switch is Tailwind `md` (768 px viewport). With text at 200 % the desktop content needs about twice the width: QA measured it overflowing at 768-1024 px and fitting at 1280 px, so the full bar needs at most `40rem` minus the header padding (it fits a 1280 px window at 32 px root).
- `src/scripts/header-mobile-menu.js:104-110`: closes the drawer on `matchMedia("(min-width: 768px)")` change through `shouldCloseDrawerOnResize` (`src/scripts/menu-logic.js:27-29`); `:100` closes on `astro:after-swap`. The site uses View Transitions (`src/layouts/Layout.astro:84`), so the header DOM is replaced on navigation.
- `src/components/BookingButton.astro`: base class `inline-flex max-w-full ...`; the default label span is `inline-flex flex-wrap ... md:contents`, so inside the drawer from 768 px the label would become three non-wrapping flex items.
- `src/scripts/focus-trap.js:13-21`: `focusableIn` skips unrendered (`offsetParent === null`) and inert elements; the closed drawer is `visibility: hidden` (`Header.astro:294-304`) and the closed overlay is `visibility: hidden; pointer-events: none` (`:312-319`).
- `scripts/reflow-sweep.mjs` (NRD-478) measures `scrollWidth` only; a `fixed` header never widens the page, so today's sweep cannot see this bug. Pure helpers in `scripts/lib/reflow-sweep.mjs`, tested in `tests/reflow-sweep.test.js` (ids `SCreflow-sweep-1..5`).
- Tests pinning the old mechanism: `tests/header-booking-cta.test.js:16-34` (`hidden`, `md:inline-flex`), `tests/header-reflow.test.js` (shrink and safe-centre classes, unchanged by this design), `tests/header-a11y.test.js:154-156` (`shouldCloseDrawerOnResize` truth table, unchanged).

## Goals / Non-Goals

**Goals:** every header control inside the window at 768-1280 px with text at 200 % by both methods; the header identical at 100 % and at 320/375 px; the drawer usable and self-closing at tablet widths; a sweep check that fails before the change.

**Non-Goals:** redesigning the bar or the drawer; changing link padding or the logo; a CI browser job; other page sections at 200 %.

## Decisions

### D1 The switch is a `rem` container query on the header, nested in the existing 768 px media query

The desktop list and the bar CTA show, and the menu button hides, inside `@media (min-width: 768px) { @container site-header (min-width: 42rem) { ... } }`, with `.site-header { container: site-header / inline-size; }` on the `<header>`. A media query in `em`/`rem` follows only the browser font setting, not `html { font-size: 200% }`; a container query's `rem` uses the root's computed font size, so it follows both methods (AC1, AC2). Keeping the 768 px media query as the outer gate makes 100 % identical at every width (AC3): from 768 px the header content box is at least 768 - 17 (classic scrollbar) - 24 (padding) = 727 px, more than `42rem` = 672 px. `42rem` sits above the measured need (the bar fits a 1280 px window at 200 %, so it needs at most 38.5rem of content box) with a margin for subpixel rounding; the static test pins it between `40rem` and `46rem`. At 200 % the desktop bar returns from a window of about 1400 px. Everything lives in the component `<style>`; no `@tailwindcss/container-queries` (PO, refinement P5).

### D2 Display is set only by component CSS on the switched elements

The switched elements lose their Tailwind display utilities (`hidden md:flex`, `hidden md:inline-flex`, `md:hidden`) so no utility competes with the container rule: `<ul class="header-desktop-nav items-center">` (`.header-desktop-nav { display: none }`, `flex` inside D1), the bar CTA gets `header-bar-cta` styled as `nav :global(.header-bar-cta)` (`display: none`, `inline-flex` inside D1; the selector reaches `BookingButton`'s root `<a>`, which merges the passed class, and outranks its `inline-flex` utility), and `#mobile-menu-btn` keeps its `flex` utility with `#mobile-menu-btn { display: none }` inside D1 (id specificity wins). The `.site-header` class is added to the `<header>`; its `w-full` width does not depend on content, so inline-size containment changes nothing visible.

### D3 The drawer and overlay rely on their closed state, and the drawer label always wraps

`md:hidden` leaves `#mobile-menu-overlay` and `#mobile-menu`: closed, they are `visibility: hidden` (overlay also `pointer-events: none`), so they are neither visible nor focusable at any width, and they must be available whenever the menu button is (768 px+ at 200 %). D6 closes an open drawer when the header switches to desktop. `#mobile-menu :global(.booking-label) { display: inline-flex; }` keeps the drawer CTA label in its wrapping layout from 768 px, overriding `BookingButton`'s `md:contents` only inside the drawer; below 768 px it already is `inline-flex`, so 320/375 px are unchanged.

### D4 The sweep measures header controls with `--header`

`parseArgs` gains `header` (default `false`) and `font` (`"root"` | `"browser"`, default `"root"`; anything else throws `UsageError`); with `--header` and no `--widths`, widths default to `[768, 1024, 1280]`. The CLI, after the page measurement, collects `header a, header button, header img` that are rendered (`getClientRects().length > 0`, computed `visibility` `visible`), clicks the «Servicios» button when rendered, waits two animation frames, adds `#servicios-menu a`, clicks it again to close, and reports each element whose `left < -0.5` or `right > innerWidth + 0.5` as `{ selector, text, left, right }` in `headerOffenders`. `summarize` sets `overflow` when the page is wider than the viewport or `headerOffenders` is non-empty; `formatTable` prints them under the row. The sweep remains QA-only, Node built-ins only.

### D5 `--font browser` doubles the browser default font size over CDP

With `--font browser`, before each navigation the CLI sends `Page.setFontSizes({ fontSizes: { standard: 32 } })` and the measure script leaves `html` untouched; with `--font root` it keeps today's `document.documentElement.style.fontSize = "200%"`. This lets QA prove AC1 and AC2 with both methods using the same tool. `Page.setFontSizes` is an experimental CDP method of the installed Chrome; if it fails the CLI exits 2 with the reason (setup error), never a false pass.

### D6 The drawer closes when the menu button stops rendering

The `matchMedia("(min-width: 768px)")` block in `header-mobile-menu.js` is replaced by a module-level `ResizeObserver` on `#mobile-menu-btn`: a button switched to `display: none` reports a zero box, which fires the observer for width changes and for text-size changes alike. The callback calls `shouldCloseDrawerOnResize(open, desktopShown)` with `desktopShown = getComputedStyle(btn).display === "none"` and closes with `setMobileMenu(false)`, which also removes the scroll lock (AC6). `observeMenuButton()` disconnects the previous observation and observes the current button; it runs at init and on `astro:page-load`, because View Transitions replaces the button. The helper keeps its signature and truth table (`tests/header-a11y.test.js`), only its second parameter is renamed `desktopShown`. Focus trap and Escape are untouched and already work wherever the button shows (AC5). Focus on auto-close (UI spec, accepted by the Tech Lead): the callback reads `menu.contains(document.activeElement)` before closing and, only when focus was inside `#mobile-menu`, moves it to the header logo link `header a[href="/"]` after `setMobileMenu(false)`, because the menu button is `display: none` at that moment and the drawer turns `visibility: hidden`, which would drop focus to `<body>` (WCAG 2.4.3); focus elsewhere is left alone. The logo link is rendered in both header states and is first in the tab order. Scroll lock without layout shift: opening the drawer adds `overflow-hidden` to `<html>`, which removes a classic (non-overlay) scrollbar and widens the header by its width (~17 px); in a band just under `42rem` that would switch the header to desktop and the observer would close the drawer at once, leaving no reachable navigation. `Header.astro` therefore sets `:global(html.overflow-hidden) { scrollbar-gutter: stable; }`, so the gutter is kept only while the lock is on and the header's room does not change when the drawer opens; with the drawer closed nothing changes (100 % identical).

### D7 Tests: a static check of the mechanism plus the sweep, as accepted in refinement

`tests/header-text-zoom.test.js` reads `Header.astro`, `header-mobile-menu.js` and `package.json` and asserts D1-D3 and D6 (container declaration, nested condition and threshold range, default and switched display rules, no `md:` display utilities on switched elements, drawer label rule, observer instead of `matchMedia`, re-observe on `astro:page-load`, unchanged dependencies). It fails on `develop` today. Real widths and both font methods are proven by the D4/D5 sweep in QA (exit 1 before, 0 after); no Playwright (refinement P4).

**Files** (layer `app`):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | modify | `scripts/lib/reflow-sweep.mjs` | `parseArgs` (`header`, `font`, header default widths), `summarize` (`headerOffenders`), `formatTable` |
| 1.1 | modify | `scripts/reflow-sweep.mjs` | header measure, «Servicios» open/close, `Page.setFontSizes` for `--font browser`, usage line |
| 1.1 | modify | `tests/reflow-sweep.test.js` | new cases, defaults updated |
| 2.1 | modify | `src/components/Header.astro` | `.site-header` container, `.header-desktop-nav`, `.header-bar-cta`, D1 rule, drawer label rule, `md:hidden` removed from button, overlay and drawer |
| 2.1 | create | `tests/header-text-zoom.test.js` | static mechanism tests |
| 2.1 | modify | `tests/header-booking-cta.test.js` | bar CTA test asserts `header-bar-cta` + `whitespace-nowrap` |
| 3.1 | modify | `src/scripts/header-mobile-menu.js` | `observeMenuButton()`, observer callback; `matchMedia` block removed |
| 3.1 | modify | `src/components/Header.astro` | `:global(html.overflow-hidden) { scrollbar-gutter: stable; }` (D6) |
| 3.1 | modify | `src/scripts/menu-logic.js` | `shouldCloseDrawerOnResize(isDrawerOpen, desktopShown)` doc only |
| 3.1 | modify | `tests/header-text-zoom.test.js` | script cases |

**Interfaces:**

```js
// scripts/lib/reflow-sweep.mjs
export function parseArgs(argv)
// -> { dist: "dist", widths: [320, 375], json: false, only: [], header: false, font: "root" }
// --header without --widths -> widths [768, 1024, 1280]; --font root|browser; other --font value -> UsageError
export function summarize(rows)
// rows[i].headerOffenders?: { selector, text, left, right }[]; overflow = pageWidth > viewportWidth || headerOffenders.length > 0

// src/scripts/menu-logic.js (unchanged signature)
export function shouldCloseDrawerOnResize(isDrawerOpen, desktopShown) // -> isDrawerOpen && desktopShown
```

```css
/* src/components/Header.astro <style> */
.site-header { container: site-header / inline-size; }
.header-desktop-nav { display: none; }
nav :global(.header-bar-cta) { display: none; }
@media (min-width: 768px) {
  @container site-header (min-width: 42rem) {
    .header-desktop-nav { display: flex; }
    nav :global(.header-bar-cta) { display: inline-flex; }
    #mobile-menu-btn { display: none; }
  }
}
#mobile-menu :global(.booking-label) { display: inline-flex; }
```

**Data:** none (no schema, storage, settings or copy change).

**Test plan (TDD order):**

1. `tests/reflow-sweep.test.js` (1.1), RED first: `SCreflow-sweep-6` AC4 (`parseArgs(["--header"])` widths `[768, 1024, 1280]`, explicit `--widths` wins; `summarize` with a non-empty `headerOffenders` and a fitting page gives `overflow: true`, exit 1; `formatTable` prints each header offender), `SCreflow-sweep-7` AC1 (`--font browser` parsed; `--font x` throws `UsageError`), update `SCreflow-sweep-2` and `SCreflow-sweep-5` defaults; `SCreflow-sweep-4` import scan still green. Evidence: on a build of the unchanged header, `node scripts/reflow-sweep.mjs --header --only /` exits 1 naming the bar CTA (AC4 "fallaba antes").
2. `tests/header-text-zoom.test.js` (2.1), RED first: `SCsite-header-4` AC4 (container, nested `@media (min-width: 768px)` → `@container site-header (min-width: Nrem)`, 40 ≤ N ≤ 46, no `md:hidden|md:flex|md:inline-flex` on switched elements, dependencies unchanged), `SCsite-header-1` AC1 AC2 (default `display: none` for `.header-desktop-nav` and `.header-bar-cta`; `#mobile-menu-btn { display: none }` only inside the condition), `SCsite-header-2` AC3 (the condition keeps the 768 px gate and N·16 ≤ 727), `SCsite-header-3` AC1 (inside the condition the list is `flex` and the CTA `inline-flex`), `SCsite-header-5` AC5 (drawer label rule). Then `tests/header-booking-cta.test.js` updated.
3. `tests/header-text-zoom.test.js` (3.1), RED first: `SCsite-header-7` AC6 (no `matchMedia("(min-width: 768px)")`; `ResizeObserver` observing `#mobile-menu-btn`; callback uses `shouldCloseDrawerOnResize` with computed `display === "none"` and `setMobileMenu(false)`), `SCsite-header-8` AC6 (`astro:page-load` re-observes after `disconnect()`), `SCsite-header-6` AC5 (Escape still `setMobileMenu(false, true)`, Tab still `trapTab`, `Header.astro` has `scrollbar-gutter: stable` under `html.overflow-hidden`), `SCsite-header-9` AC6 (the observer callback captures `menu.contains(document.activeElement)` before `setMobileMenu(false)` and then focuses `header a[href="/"]` only when it was true).
4. Every task: `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`.

Fakes/fixtures: none new; tests read sources as `tests/header-reflow.test.js` does, and the sweep lib tests use plain row objects as today.

**Real-browser / e2e checks** (QA, Chrome via devtools-mcp, plus the sweep):

- `node scripts/reflow-sweep.mjs --header` and `--header --font browser` on the PR build: exit 0 at 768, 1024, 1280; `--header --widths 1440` exit 0 (desktop bar at 200 % with «Servicios» open); default sweep (320, 375) exit 0.
- 768, 1024 and 1280 px with `html { font-size: 200% }` and with Chrome's font size at «Muy grande»/32 px: logo and menu button visible; Tab order never lands outside the window (AC1, AC2).
- 100 % at 1280, 768, 375, 320 px and 200 % at 375, 320 px: header screenshots match `develop` (AC3).
- 900 px at 200 %: open the drawer, Tab/Shift+Tab stay inside, Escape closes and focuses the button; the drawer CTA label wraps inside the drawer (AC5).
- Drawer open at 900 px / 200 %, then set text to 100 % (and separately widen to 1500 px): drawer and overlay close, `overflow-hidden` gone from `<html>` and `<body>`; repeat after navigating to another page (AC6).
- Desktop at 100 %: «Servicios» dropdown opens on hover, click and keyboard as before.

**ADRs relied on:** ADR 0008 (English identifiers and comments, Spanish copy); the "No inline scripts" invariant (script stays in `src/scripts/`, state inside the module). No new ADR: the container query is local to the header.

## Risks / Trade-offs

- [At 200 % the desktop bar is replaced by the menu button up to about 1400 px, including 1280 px where it fitted before] → allowed by AC1 ("o están en un menú desplegable que se abre desde un botón visible"); the `42rem` margin avoids clipping by subpixel and scrollbar differences. Lowering it towards `40rem` later is a one-line change guarded by the sweep.
- [Browsers without container queries (Safari < 16, Chrome < 105) ignore D1, so they show the menu button at every width] → functional fallback; current browser support makes it marginal.
- [Nested `@container` inside `@media` in an Astro scoped `<style>` that also runs Tailwind's PostCSS] → standard CSS; the build plus the sweep prove the output. If the toolchain misplaces the nesting, the developer may write the two conditions on the same rules in the order shown, never as Tailwind arbitrary variants.
- [Some engines once applied layout containment with `container-type`] → the `<header>` is already `fixed` with no fixed or absolute descendants outside `li.relative`, so becoming a containing block changes nothing.
- [`Page.setFontSizes` is experimental CDP] → failure exits 2 (setup error), never a silent pass; `--font root` stays the default.
- [`ResizeObserver` fires once on observe] → the callback is a no-op while the drawer is closed.
- [Removing a classic scrollbar on scroll lock widens the header and could cross `42rem`, closing the drawer as it opens] → `scrollbar-gutter: stable` on `html.overflow-hidden` (D6); static test under `SCsite-header-6`, real-browser check with classic scrollbars near the threshold.

## UI spec

Scope: the fixed site header on every public page (`src/components/Header.astro`) and its drawer (`#mobile-menu`, `#mobile-menu-overlay`, `src/scripts/header-mobile-menu.js`). No new screen, component, token or copy: the change decides *when* each existing header state shows, and makes the existing drawer usable at tablet widths. Design skill: `impeccable:impeccable` context loaded (PRODUCT.md, DESIGN.md); its setup/interview steps were skipped and the guidance below follows the existing design system.

### Header: two existing states, switched by text-relative room

1. **Screens and layout.** Same regions and order as today, inside the centred pill `nav` (`bg-gray-800/90`, `rounded-full`, `px-3`):
   - **Desktop bar** (viewport >= 768 px AND header content box >= `42rem`): logo link → desktop list («Servicios» dropdown button, «Casos de éxito», «Sobre mí», «Contacto») → «Reservar» bar CTA. No menu button.
   - **Compact bar** (any other case): logo link → menu button (`#mobile-menu-btn`). No desktop list, no bar CTA. This is pixel-for-pixel today's 320/375 px header, now also used at 768 px to about 1400 px when text is at 200 %.
   - The pill keeps `[justify-content:safe_center]`: in the compact bar at tablet widths it stays a short centred pill (logo + button), exactly as on mobile today. Assumption: no stretching of the pill to full width at tablet widths; the story's non-goal is "redesigning the bar".
2. **Hierarchy.** Desktop bar: unchanged (logo as home, nav links, «Reservar» as the one filled blue button). Compact bar: the menu button is the only control besides the logo; the primary conversion lives as the first item of the drawer (the full-width `BookingButton` above a `border-b border-gray-700` divider), as on mobile today. Assumption: no extra booking button in the compact bar at tablet widths; it would have to fit beside the logo at 200 %, which is the overflow this story removes.
3. **States.** No data-driven elements. Header states: desktop bar / compact bar (above). Unchanged: active link `text-blue-500` + `aria-current="page"`, «Servicios» active when a service page is current, scroll-driven pill background (`nav-shadown` keyframes).
4. **Copy.** No new or changed strings. Existing strings that must stay verbatim: «Servicios», «Casos de éxito», «Sobre mí», «Contacto», «Reservar» (visible) with `aria-label="Reservar una primera sesión"`, menu button `aria-label="Abrir menú de navegación"`, logo `alt="Nuria Romero, nuriaromero.dev"`.
5. **Design system reuse.** Existing classes only: `navLinkClass` (`min-h-12`, `px-2.5 lg:px-3.5`, `hover:text-blue-500`), `BookingButton` (`src/components/BookingButton.astro`, base `rounded-full border-blue-400 bg-blue-600 ... focus-visible:ring-blue-500/80`), icons `src/components/icons/Menu.astro` and `X.astro` (`size-5`), the `.servicios-panel` dropdown. The only new selectors are the D1/D2 mechanism classes (`.site-header`, `.header-desktop-nav`, `.header-bar-cta`); they carry display rules only, no colour, spacing or type.
6. **Responsive.**

   | Viewport | Text 100 % | Text 200 % (either method) |
   |---|---|---|
   | 320, 375 px | compact (unchanged) | compact (unchanged) |
   | 768 to 1279 px | desktop bar (unchanged) | compact |
   | 1280 px | desktop bar (unchanged) | compact (before: desktop bar that fitted; accepted by AC1) |
   | about 1400 px and wider | desktop bar (unchanged) | desktop bar, «Servicios» dropdown and «Reservar» inside the window |

   Between 150 % and 200 % text the switch point moves proportionally (`42rem` of header width); no intermediate layout exists and none is added.
7. **Interactions.** The switch is instant, no transition or animation: one state replaces the other on the next layout, whether caused by a window resize or a text-size change. Hover, focus, dropdown open on hover/click/keyboard: unchanged in the desktop bar.
8. **Accessibility hand-off.** Tab order compact bar: logo link → menu button. Desktop bar: logo → «Servicios» → dropdown links when open → «Casos de éxito» → «Sobre mí» → «Contacto» → «Reservar». The hidden state's controls are `display: none`, so they are out of the tab order and the accessibility tree; no control may stay focusable while outside the window (AC2). The menu button keeps `aria-expanded` and `aria-controls="mobile-menu"`.
9. **GEO-ready content.** n/a (no content change; site chrome only).

### Drawer at tablet widths and its auto-close

1. **Screens and layout.** Unchanged markup and look: right-hand panel `w-[min(340px,85vw)]`, full height (`100dvh`), `bg-gray-800/95`, `border-l border-gray-700`, `backdrop-blur`; close button top right; booking CTA first; then «Servicios» accordion, «Casos de éxito», «Sobre mí», «Contacto». Overlay `bg-black/50` over the page. From 768 px it simply becomes reachable when the compact bar shows; at 900 px it stays 340 px wide on the right, it never grows to fill the tablet.
2. **Hierarchy.** Booking CTA first (primary), nav links after (secondary), as today.
3. **States.**
   - Closed: drawer and overlay `visibility: hidden` (overlay also `pointer-events: none`); not visible, not focusable, at every width.
   - Open: drawer slides in (`transform 0.3s ease`), overlay fades in, page scroll locked (`overflow-hidden` on `<html>` and `<body>`).
   - Booking CTA label at 768 px and wider: wraps inside the drawer (`.booking-label` stays `inline-flex flex-wrap justify-center`), never overflows the panel. Below 768 px: unchanged.
   - Auto-closed (header switched to the desktop bar while open): drawer slides out with its existing 0.3 s transition, overlay fades out, scroll lock removed, «Servicios» accordion collapsed (existing `closeAllAccordions`).
4. **Copy.** No new strings. Existing: dialog `aria-label="Menú de navegación"`, close `aria-label="Cerrar menú"`, accordion `aria-label="Mostrar submenú de Servicios"`, drawer CTA «Reserva una primera sesión» (`aria-label` the same).
5. **Design system reuse.** `BookingButton` default label (`w-full`), `.mobile-accordion-*` styles, `focus-trap.js` (`focusableIn`, `nextFocusIndex`), `setMobileMenu` / `trapTab` in `header-mobile-menu.js`.
6. **Responsive.** 320 to 767 px: unchanged. 768 px and wider: available only while the compact bar shows (text enlarged); same 340 px panel. At 200 % text, longer items («Casos de éxito», group headings, service links) may wrap to two lines inside the panel; the panel scrolls (`overflow-y-auto overscroll-contain`), it never scrolls horizontally.
7. **Interactions.** Open from the menu button; close by close button, overlay click, Escape (focus returns to the menu button), link navigation, or auto-close. Tab and Shift+Tab cycle inside the drawer while open (AC5). Auto-close needs no confirmation (no user data at stake).
   - Assumption (focus on auto-close): if keyboard focus is inside `#mobile-menu` when the drawer auto-closes, move focus to the header logo link (`header a[href="/"]`, always rendered in both states and first in tab order). Reason: the menu button is `display: none` at that moment so `setMobileMenu(false, true)` cannot return focus to it, and leaving focus in a panel that becomes `visibility: hidden` drops it to `<body>` (WCAG 2.4.3). When focus is elsewhere, do not move it. This stays inside the D6 callback in `src/scripts/header-mobile-menu.js`; see the open question to the Tech Lead.
8. **Accessibility hand-off.** On open, focus goes to the first focusable in the drawer (close button), as today. On auto-close no live-region announcement. Assumption: the visible change of the whole header is the feedback, and the user caused it (resize or text size). `aria-expanded` on the menu button returns to `"false"` on every close path, auto-close included (already done by `setMobileMenu`).
9. **GEO-ready content.** n/a.
