## Context

Story [NRD-478](https://nuriaromerodev.atlassian.net/browse/NRD-478), M1 (epic NRD-2), Sprint 33, branch `feat/NRD-478-hero-text-zoom-reflow` cut from `develop` (1f36567). First of the series NRD-478 → NRD-484 → NRD-485 (PO order, 2026-12-09); blocks NRD-480, NRD-485 and NRD-486.

**Series and edit surfaces.** NRD-484 shares no file with this change. NRD-485 shares no file either, but builds on D1 (the `template.css` break rule that covers the `em.tpl-accent` headlines of `/blog/` and `/inteligencia-artificial/`) and D2 (the closing grid used by `/404`), and its QA uses the sweep of D5.

Code as it stands (`develop` 1f36567):

- `src/components/seo-local/SeoLocalHero.astro:49-54`: `.hero { display: grid }` with no `grid-template-columns` below 768 px, so the implicit `auto` track is at least the min-content width of its widest item (a long word of the display title at 72 px, the booking button). `:115-123` sets the two-column and solo tracks from 768 px. Used by 14 pages (`/`, `/404`, `/blog/`, `/contacto/`, service pages, `/portfolio/`, `/recursos/`, `/sobre-mi/`).
- `src/components/seo-local/SeoLocalClosing.astro:79-85`: `.closing-inner { display: grid }`, same gap: no column below 768 px; `:108-117` sets the 768 px tracks. Holds a `BookingButton` and a `.closing-display` title.
- `src/styles/template.css:60-87`: `.tpl-kw`, `.tpl-display` (`text-wrap: balance`), `.tpl-answer`; no word breaking. `SectionHeading.astro:31-33` renders them; `.tpl-accent` is an `<em>` inside `.tpl-display`.
- `src/components/PageUpdated.astro:22-28`: `.page-updated { white-space: nowrap }`, pinned by `tests/page-freshness.test.js:107`. It sits in the wrapping flex row `.page-meta` of `ServiceLayout.astro:150-157` and in `.home-updated` of `src/pages/index.astro:282`.
- `src/components/BookingButton.astro:16-17`: base class `inline-flex items-center justify-center gap-2 ...` with no wrap. The default label is three flex items (`Reserva una `, `<span class="booking-first-word">primera </span>`, `sesión`) plus the icon; with `nowrap` the button's minimum is the sum of the three words (478 px at 375 px with text at 200 %). Markup pinned by `tests/google-calendar-reserva.test.js:46-63`; `Header.astro` passes `hidden md:inline-flex whitespace-nowrap` (`tests/header-booking-cta.test.js:22`), so the header CTA is not shown below 768 px.
- Existing reflow pattern: `tests/footer-reflow.test.js`, `tests/header-reflow.test.js` (source-class assertions, one test per cause), `src/components/Footer.astro:45` (`[overflow-wrap:anywhere]`).
- Node is v24 (global `WebSocket`); Chrome is installed at `/Applications/Google Chrome.app`. No browser dependency in `package.json`.

## Goals / Non-Goals

**Goals:** hero, closing, update date and every booking button fit 320 and 375 px with text at 200 %; layout at 100 % unchanged; a QA sweep that reports page width against viewport width for every public page.

**Non-Goals:** legal pages, contact email, post title (NRD-484); proof section, project cards, review bento, listing mock, related links (NRD-485); niche pages (NRD-486); 768 px (NRD-480); a CI browser job.

## Decisions

### D1 One break rule for the template typography

`src/styles/template.css` gets one rule `.tpl-kw, .tpl-display, .tpl-answer { overflow-wrap: break-word; }`. `break-word` only breaks a word that cannot fit its line, so any heading that fits today renders the same at 100 % (AC2). It is the common root the sweep pointed at: every template heading and accent (`em.tpl-accent` inherits it) goes through these classes, including the post title (`h1.tpl-display`). `anywhere` is not used here because it also lowers min-content sizes and could change content-sized layouts; containers get their own fix (D2).

### D2 Explicit single column for hero and closing below 768 px

The base `.hero` and `.closing-inner` rules get `grid-template-columns: minmax(0, 1fr)`, the pattern of the footer fix (NRD-445) and of `.hero.hero-solo` from 768 px. The track then equals the container width instead of the min-content of its widest item, so D1 can break the long word and the button can wrap (D4). At 100 % the column already equals the container width, so nothing moves. The closing goes here, not in NRD-485, because it hosts a booking button that AC1 measures on every page and has the same root cause as the hero.

### D3 The update date wraps between words

`white-space: nowrap` leaves `.page-updated`; the label wraps between words only when it does not fit. In the `.page-meta` wrapping flex row an item moves to its own line at its max-content width before it shrinks, so at 100 % the label stays on one line exactly where it is today. `tests/page-freshness.test.js:107` is updated in the same commit to assert the absence of `nowrap` (it pinned the old rule).

### D4 The booking button may wrap its label, markup unchanged

The base class gains `flex-wrap max-w-full text-center`. The three label items and the icon can then form several flex lines, and the button can be no wider than its container. Markup, visible label and `aria-label` stay byte-identical, so `tests/google-calendar-reserva.test.js` keeps passing and the `<main>` markup comparison of the reference page reports no difference. At 100 % the label fits on one line and renders as today. Wrapping the label in one extra `<span>` was rejected: it changes the markup and the gap spacing at 100 %.

### D5 The sweep is a Node script over CDP, split into a pure lib and a CLI

`scripts/lib/reflow-sweep.mjs` holds the deterministic parts, tested with node:test: `parseArgs(argv)`, `listPages(distDir)` (sitemap `<loc>` paths plus `/404.html`), `chromePath(env, platform)`, `summarize(rows)` (overflow flag and exit code) and `formatTable(rows)`. `scripts/reflow-sweep.mjs` is the thin CLI: a `node:http` static server on `127.0.0.1:0` over the build directory (directory index, MIME by extension), Chrome spawned with `--headless=new --remote-debugging-port=0 --user-data-dir=<mkdtemp>` (port read from `DevToolsActivePort`), one CDP session over the global `WebSocket`, `Emulation.setDeviceMetricsOverride({ width, height: 800, deviceScaleFactor: 1, mobile: false })` (desktop window, as in the TL and QA sweeps), navigate, set `document.documentElement.style.fontSize = "200%"`, await `document.fonts.ready` and two animation frames, then measure. Chrome and the server close and the temp profile is removed in a `finally`. It is not in `package.json` scripts nor CI, as the PO accepted.

### D6 Tests by source rule, one per cause

`tests/template-reflow.test.js` reads the five component sources and asserts each rule (pattern of `tests/footer-reflow.test.js`), extracting the base rule outside `@media` blocks so a rule only inside a media query does not pass. Real widths are proven by QA with the sweep, not in CI (story notes).

**Files** (layer `app`):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | create | `scripts/lib/reflow-sweep.mjs` | `parseArgs`, `listPages`, `chromePath`, `summarize`, `formatTable` |
| 1.1 | create | `scripts/reflow-sweep.mjs` | CLI: static server, Chrome over CDP, measurement |
| 1.1 | create | `tests/reflow-sweep.test.js` | lib tests, import scan |
| 2.1 | modify | `src/styles/template.css` | `.tpl-kw, .tpl-display, .tpl-answer` break rule |
| 2.1 | modify | `src/components/seo-local/SeoLocalHero.astro` | base `.hero` columns |
| 2.1 | modify | `src/components/seo-local/SeoLocalClosing.astro` | base `.closing-inner` columns |
| 2.1 | create | `tests/template-reflow.test.js` | hero, closing, typography tests |
| 2.2 | modify | `src/components/PageUpdated.astro` | `.page-updated` without `nowrap` |
| 2.2 | modify | `src/components/BookingButton.astro` | `baseClass` |
| 2.2 | modify | `tests/template-reflow.test.js` | update date and button tests |
| 2.2 | modify | `tests/page-freshness.test.js` | `:107` asserts no `nowrap` |

**Interfaces** (`scripts/lib/reflow-sweep.mjs`):

```js
export function parseArgs(argv) // -> { dist: "dist", widths: [320, 375], json: false, only: [] }; throws UsageError on an unknown flag or a non-numeric width
export function listPages(distDir) // -> string[] paths from sitemap-*.xml (not sitemap-index.xml) <loc> pathnames, deduplicated, in sitemap order, plus "/404.html" when it exists; throws when distDir has no sitemap
export function chromePath(env, platform) // -> env.CHROME_PATH || darwin "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" || linux "google-chrome" || win32 Program Files path
export function summarize(rows) // rows: { path, width, pageWidth, viewportWidth, offenders }[] -> { rows: [...with overflow: pageWidth > viewportWidth], exitCode: 0 | 1 }
export function formatTable(rows) // -> string, one line per row: path, width, pageWidth/viewportWidth, OK|OVERFLOW, then indented offenders
```

CLI: `node scripts/reflow-sweep.mjs [--dist dir] [--widths 320,375] [--only /a/,/b/] [--json]`. Offender entry: `{ selector, right, width }` (tag, id and first class, the five largest `right` values among elements whose `getBoundingClientRect().right > innerWidth + 0.5`).

**Data:** none (no schema, storage or settings change).

**Test plan (TDD order):**

1. Task 1.1, `tests/reflow-sweep.test.js` first (RED: module missing): `parseArgs` defaults and flags, usage error (SCreflow-sweep-2); `listPages` on a `mkdtemp` build dir with `sitemap-index.xml`, `sitemap-0.xml` naming `/`, `/contacto/`, `/blog/x/` and a `404.html` and an `informes/` folder → `["/", "/contacto/", "/blog/x/", "/404.html"]` (SCreflow-sweep-3, AC4); `summarize` marks overflow and returns exit 1, exit 0 when all fit (SCreflow-sweep-2); `formatTable` prints path, width, both widths, `OVERFLOW` and offenders (SCreflow-sweep-1, AC4); `--json` shape from `summarize` rows (SCreflow-sweep-5); `chromePath` honours `CHROME_PATH`; both script sources import only `node:` modules, `package.json` dependencies have no new key and `.github/workflows/ci.yml` does not mention `reflow-sweep` (SCreflow-sweep-4, AC4). Then the lib and the CLI.
2. Task 2.1, `tests/template-reflow.test.js` (RED on the current sources): base `.hero` rule has `grid-template-columns: minmax(0, 1fr)` and the 768 px rule keeps `minmax(0, 1.05fr) minmax(0, 0.95fr)` (SCpage-template-1, SCpage-template-3, AC1, AC3); base `.closing-inner` the same, 768 px keeps `minmax(0, 1.1fr) minmax(0, 0.9fr)` (SCpage-template-2, SCpage-template-3, AC1); `template.css` has one rule whose selector list covers `.tpl-kw`, `.tpl-display` and `.tpl-answer` with `overflow-wrap: break-word` and no `anywhere` (SCpage-template-1, SCpage-template-3, AC1, AC2).
3. Task 2.2, same file (RED): `PageUpdated.astro` has no `nowrap` (SCpage-template-5, SCpage-template-7, AC1); `baseClass` contains `flex-wrap`, `max-w-full`, `text-center` and still `inline-flex` (SCpage-template-6, SCpage-template-7, AC1); default label markup and `aria-label` unchanged (SCpage-template-7, AC2). Update `tests/page-freshness.test.js:107` to `assert.doesNotMatch(component, /nowrap/)`.
4. Every task closes with `node --test tests/*.test.js`, `pnpm build` and `pnpm check:seo:dist` green (AC3). SCpage-template-4 (AC2) is proven by QA.

**Real-browser / e2e checks** (QA, at the PR head build):

- `node scripts/reflow-sweep.mjs` after `pnpm build`: for every page with the template hero, closing, update date or booking button, those elements are not among the offenders at 320 and 375 px (AC1, AC4). Pages still overflowing because of NRD-484/NRD-485 causes (legal text, post title, proof section, bento, listing mock, related links) or parked pages (NRD-486) are expected; the report names their offenders.
- At 320 and 375 px with text at 200 %: the hero title breaks long words and reads in full; the booking button wraps its label inside the viewport, focus ring visible; the update date wraps (AC1).
- Screenshots before/after at 1280 and 375 px with text at 100 % of `/`, `/seo-local-sevilla/`, `/blog/`, `/contacto/`, `/diseno-web-sevilla/` (`.page-meta`): identical (AC2).

**ADRs relied on:** 0006 (node:test and TDD), 0014 (template section components and `template.css` tokens), 0003 (single app layer).

## Risks / Trade-offs

- `break-word` splits a long word at any character, not at a syllable; accepted (story: read in full, several lines if needed) and consistent with NRD-484 notes. `hyphens: auto` was not used because it would also change titles at 100 %.
- The rule in `template.css` also reaches `h1.tpl-display.post-title` on posts; NRD-484 still adds its own post-title rule so the post layout keeps the guarantee if the template typography changes.
- The sweep depends on a local Chrome; a missing Chrome exits 2 with the path tried. `CHROME_PATH` overrides it.
- A wrapped booking button at 200 % is taller; accepted (it is the requirement).

## UI spec

Scope: a hardening change. No new screen, component, copy, token or navigation. Every rule below must produce **zero visual difference at 100 % text** (AC2) and only act at 320 and 375 px with text at 200 % (AC1). Design system: `DESIGN.md` ("Buttons and focus", "Hero", "Closing"), `src/styles/template.css` tokens; nothing new is introduced. "New component": none.

### Template hero (`src/components/seo-local/SeoLocalHero.astro`)

1. **Layout**: below 768 px one column, `minmax(0, 1fr)` (D2). Order unchanged: keyword heading (`.tpl-kw`, the `h1`), display title (`.hero-display`), subtitle, actions row (booking button, then the underlined `.hero-link`), then the visual slot below. From 768 px the existing two tracks and `.hero-solo` stay as they are.
2. **Hierarchy**: the display title stays the main information and the booking button the primary action at every size and zoom; nothing hides, shrinks or reorders at 200 %.
3. **States**: static; n/a (no data loading). Text at 200 %: the title breaks only a word that cannot fit its line (D1); `max-width: 16ch`, `clamp()` size, `line-height: 1.04` and `text-wrap: balance` stay. The `.hero-actions` row already wraps (`flex-wrap: wrap`, `gap: 0.75rem 1.5rem`): at 200 % the secondary link drops under the button, left-aligned; no change needed.
4. **Copy**: unchanged.
5. **Reuse**: `.tpl-kw`, `.tpl-display`, `.tpl-answer` (`src/styles/template.css`), `BookingButton`.
6. **Responsive**: 320 px and up as above; the hero visual keeps its existing behavior and must not become an offender (it sits in the same `minmax(0, 1fr)` track). 768 px with text at 200 % is NRD-480; do not touch it here.
7. **Interactions**: unchanged (`.hero-link` hover `--sky-accent`, focus 2px `--sky-signal` outline, 4px offset).
8. **A11y**: no `overflow: hidden`, `text-overflow: ellipsis` or `line-clamp` on any of these elements: the fix is wrapping, never clipping (AC1 "se lee entero"). No `hyphens: auto` (would change titles at 100 %).

### Template closing (`src/components/seo-local/SeoLocalClosing.astro`)

1. **Layout**: below 768 px `.closing-inner` is one `minmax(0, 1fr)` column (D2); order unchanged: display title, lede, booking button, muted `.meta` line, then the static listing mock. `max-width: 56rem` and the 768 px tracks (`1.1fr / 0.9fr`, `.closing-solo` single) stay.
2. **Hierarchy**, **copy**, **interactions**: unchanged. States: n/a.
3. **Text at 200 %**: `.closing-display` (a `.tpl-display`) breaks an unfitting word like the hero title; the `.meta` line wraps normally.
4. **Responsive**: as the hero. The band `.closing` already has `overflow: hidden` (it clips the decorative radial `::before` and the `-1rem` inline bleed); keep it, but it must not be what hides the title or button: at 200 % the title, lede, button and meta must be fully visible inside the band, not cut at its edge. Assumption: QA checks this visually, because clipped children can still pass a page-width measurement.

### Template typography (`src/styles/template.css`)

- One rule `.tpl-kw, .tpl-display, .tpl-answer { overflow-wrap: break-word; }` (D1). The serif accent `em.tpl-accent` inherits it; it keeps its `--accent-size`, colour and italic. A broken word continues on the next line with the same `line-height`; no hyphen glyph is inserted (accepted in Risks).

### Update date (`src/components/PageUpdated.astro`)

1. **Placement**: unchanged: `.page-meta` row of `ServiceLayout.astro` (right of the breadcrumbs, or on its own line when the row wraps) and `.home-updated` on `/`.
2. **Behavior**: `white-space: nowrap` removed (D3). At 100 % it stays on one line exactly where it is today. At 200 % it wraps **between words** only; the break falls naturally after `Actualizado:` so the month and year (`<time>`) read together on the second line. Assumption: no `white-space: nowrap` is added back to `<time>` itself, because a long month name ("septiembre de 2026") at 200 % and 320 px must still be able to wrap; the natural break after the colon is preferred, not forced.
3. **Copy**: unchanged: `Actualizado:` + `formatMonthYear(date)`. Tokens unchanged: `--text-muted` label, `--text-secondary` date, `0.875rem`, `line-height: 1.5`. Alignment stays left (start) when wrapped.
4. **A11y**: no change; the date stays a `<time datetime>`.

### Booking button (`src/components/BookingButton.astro`)

1. **Look**: the site-wide `action-blue` pill per `DESIGN.md` "Buttons and focus": `rounded-full`, `border-blue-400`, `bg-blue-600`, white `font-medium`, `px-4 py-2`, `shadow-sm`. Unchanged at 100 %.
2. **Behavior** (D4): the base class gains `flex-wrap max-w-full text-center`. When the label does not fit its container, the flex items (icon, `Reserva una `, `primera `, `sesión`, or the single custom label) wrap onto several centered lines (`justify-center` already in the class); the button is never wider than its container. The icon stays at the start of the first line. Below 370 px `primera ` stays hidden by the existing `.booking-first-word` rule, so at 320 px the visible label is "Reserva una sesión"; keep that rule.
3. **Row spacing**: Assumption: replace `gap-2` with `gap-x-2 gap-y-1`, so wrapped lines sit 0.25rem apart and read as one label instead of separate chips; the horizontal gap stays 0.5rem, so the single-line button at 100 % is pixel-identical. If the Tech Lead prefers the class list untouched beyond D4, keep `gap-2` (lines 0.5rem apart); both pass AC1.
4. **Shape when wrapped**: keep `rounded-full`. With `px-4` the text stays clear of the curved ends on a two- or three-line button; do not switch to a smaller radius at 200 % (one pill shape site-wide).
5. **Custom labels** (`PricingCard`, `SeoLocalPlans`, `SeoLocalFaq`, `CTASection`, `ServiceHero`, hero and closing `ctaLabel`): same class, so a long label wraps inside the pill; at 200 % the icon may sit alone on the first line above the label. Accepted: the label reads in full and the pill stays inside the viewport.
6. **Header CTA** (`Header.astro`, `hidden md:inline-flex ml-2 shrink-0 whitespace-nowrap`, label "Reservar"): not visible below 768 px; `shrink-0` and `whitespace-nowrap` keep it on one line at 768 px and up; no change. Mobile menu button (`class="w-full"`): unchanged, full width.
7. **States and interactions**: hover `bg-blue-700`, `transition`, `focus-visible:ring` (`ring-blue-500/80`, offset 2) unchanged. The focus ring must surround the whole multi-line pill (it does, being a box-shadow on the `<a>`).
8. **A11y**: markup, visible label, `aria-label="Reserva una primera sesión"`, `target="_blank"` and `rel` byte-identical (D4). Tap target grows with the wrapped label; never smaller than today.

### Not applicable

Loading, empty, error and success states (static content); new copy; GEO content (no section text changes; the brand string, `Actualizado` date source and direct answers are untouched); motion (no new transitions; the scroll-driven listing animation is out of scope).
