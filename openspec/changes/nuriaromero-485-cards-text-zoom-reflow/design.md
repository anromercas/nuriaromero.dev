## Context

Story [NRD-485](https://nuriaromerodev.atlassian.net/browse/NRD-485), M1 (epic NRD-2), Sprint 33, branch `feat/NRD-485-cards-text-zoom-reflow` cut from `develop` (1f36567). Last of the series NRD-478 → NRD-484 → NRD-485; **blocked by NRD-478 and NRD-484**: development starts after both are merged into `develop` and this branch is updated from it.

**Series and edit surfaces.** This change edits no file of NRD-478 (`template.css`, `SeoLocalHero`, `SeoLocalClosing`, `PageUpdated`, `BookingButton`, `scripts/reflow-sweep.mjs`) or NRD-484 (`LegalLayout`, `contacto.astro`, `BlogPostLayout`). It depends on NRD-478 D1 (break rule on `.tpl-display`, which carries `em.tpl-accent`), NRD-478 D2 (closing grid, the `/404` closing) and the sweep (QA and AC5), and on NRD-484 for the content text that the AC5 whole-page sweep includes.

**Re-measurement note (PO, refinement P4).** The PO asked to re-measure AC3 (`/404`, `/blog/`, `/inteligencia-artificial/`) with NRD-478 done before this design. NRD-478 is not merged yet, so the re-measurement is done by reasoning on NRD-478's design, and repeated in the real browser as the first step of task 1.1: the accent headlines and the `/404` closing are expected to pass with NRD-478 alone (D7), which is why they get no code here. If they pass, the PO may review the points (size note in the tracker summary).

Code as it stands (`develop` 1f36567):

- `src/components/seo-local/RealProof.astro:61-65`: `.proof { display: grid }` with no columns, so the implicit `auto` track is at least the min-content of its widest item; `:72-80` `.quote { display: grid }` with no base columns (`:146-151` sets `minmax(0, 1fr) auto` from 768 px); `:86-92` quote text; `:94-101` `figcaption` wrapping flex with `.author` (`:119-122`) and the reviews link (`:124-128`, `margin-left: auto`). The quote renders only when `getGoogleReviews()` returns data, i.e. only in the Netlify production build (`src/lib/google-reviews.ts:79-80`); `tests/helpers/places-fetch-stub.mjs` + `tests/helpers/isolated-build.mjs` (ADR 0019) produce an isolated production build with a sample review.
- `src/components/Projects.astro`: `ink` variant (`/portfolio/`, `/sobre-mi/`): `:230-233` `.ink-projects { display: grid }` and `:235-242` `.ink-project { display: grid }`, no base columns (`:300-315` sets them from 768 px); `:260-274` body title and text; `:293-298` `.ink-links` wrapping flex with "Visitar <host>" links (`arkadycelebraciones.es` is one long token). `legacy` variant (default of `RealProof`: `/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/desarrollo-software-medida/`, `/seo-local-sevilla/`): `:186` title `text-2xl font-bold`, `:188` tag list `flex flex-row mb-2 gap-x-2` with no wrap.
- `src/components/seo-local/ReviewBento.astro:61-65`: `.bento { grid-template-columns: 1fr }`; `1fr` is `minmax(auto, 1fr)`, so the track cannot go below the min-content of a tile. `:67-82` sets 768 and 1024 px tracks with `minmax(0, 1fr)`. Used on `/`, `/automatizaciones/`, `/desarrollo-software-medida/`, `/inteligencia-artificial/`, `/seo-para-ia/`, `/seo-local-sevilla/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/`.
- `src/components/seo-local/ListingMock.astro:95-99` `.body { display: grid }`, no columns; `:101-113` `.name`, `.category`; `:121-127` `.rating-row` flex without wrap (five stars plus "Reseñas de clientes"). `.listing` has `overflow: hidden`, so at 200 % its content is clipped rather than read in full.
- `src/components/seo-local/SeoLocalRelated.astro:54-65`: each link is an `inline-block` pill inside wrapping flex rows; a long word ("Automatizaciones" at 0.9rem with text at 200 %) plus padding exceeds 288 px.
- Pattern: `tests/footer-reflow.test.js`, `tests/tienda-online-template.test.js:50` (asserting `minmax(0, 1fr)` in a component rule).

## Goals / Non-Goals

**Goals:** proof section, review quote, project cards, bento tiles, listing mock and related links fit 320 and 375 px with text at 200 %; nothing moves at 100 %; with NRD-478 and NRD-484, every non-parked public page fits (AC5).

**Non-Goals:** `BentoTile.astro`, the template typography and closing (NRD-478), long content text (NRD-484), parked pages (NRD-486), 768 px (NRD-480), any change to proof content.

## Decisions

### D1 Proof section and quote get an explicit single column

The base `.proof` and `.quote` rules get `grid-template-columns: minmax(0, 1fr)`, the hero and footer pattern; the 768 px quote tracks stay. The quote text (`blockquote p`) gets `overflow-wrap: break-word`; `.author` and `figcaption a` get `overflow-wrap: anywhere` because they are flex items, whose minimum width is their min-content, and only `anywhere` lowers it. Every rule acts only on content that would overflow, so the section is unchanged at 100 % (AC4). AC7 is proven with the stubbed sample review, not a real one (story notes; real proof only).

### D2 Project cards: same single column for ink, wrapping tags for legacy

`ink`: base `.ink-projects` and `.ink-project` get `minmax(0, 1fr)`; `.ink-body` gets `overflow-wrap: break-word` (title, text, tags inherit it); `.ink-links a` gets `overflow-wrap: anywhere` (flex items, long hostname). `legacy`: the tag list at `:188` gains `flex-wrap gap-y-2` and the title at `:186` gains `break-words`. At 100 % the tags fit on one line, so `flex-wrap` and the row gap change nothing. One component, both variants, because AC1 covers every page with the section whatever its variant (refinement P2).

### D3 Bento grid track becomes minmax(0, 1fr)

Only the base `.bento` track changes, from `1fr` to `minmax(0, 1fr)`, as the wider breakpoints already do. The tile (`BentoTile`) is a column flex box whose text already wraps at its width once the track can shrink; the sweep located the overflow in the grid, not in the tile (refinement P3), so `BentoTile.astro` is not edited.

### D4 Listing mock body gets an explicit column and a wrapping rating row

`.body` gets `grid-template-columns: minmax(0, 1fr)`, `.rating-row` gets `flex-wrap: wrap`, `.name` and `.category` get `overflow-wrap: break-word`. With NRD-478's hero column the mock no longer widens the page, but its `overflow: hidden` would clip the rating row; these rules keep every line readable (AC3 "se lee entero").

### D5 Related-link pills are at most the row width and break inside

The link rule gets `overflow-wrap: anywhere` and `max-width: 100%`: `anywhere` lowers the pill's min-content so the flex rows can wrap it, and `max-width` keeps the pill inside its row. Pills that fit render as today. The component is also used by the post layout (`BlogPostLayout.astro:6`); the same guarantee applies there.

### D6 Tests by source rule, one file, one test per cause

`tests/section-reflow.test.js` reads the five components plus `SectionHeading.astro` and asserts each rule, extracting base rules outside `@media` blocks and checking that the media rules keep their tracks. Real widths are proven by QA with `scripts/reflow-sweep.mjs` (NRD-478), not in CI.

### D7 Accent headlines and the 404 closing are verified, not changed; AC5 closes with the sweep

The `em.tpl-accent` phrases sit inside `.tpl-display` (`SectionHeading.astro:32`), which NRD-478 D1 makes break, and the `/404` closing grid is NRD-478 D2. This change adds no rule for them, only a regression assertion (accent inside the display element) and the QA check. AC5 is verified with the full sweep at the PR head; an offender left in a non-parked page outside the components of this design goes back to the TL through `needs-tech-answer` instead of being patched ad hoc.

**Files** (layer `app`):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | modify | `src/components/seo-local/RealProof.astro` | base `.proof`, base `.quote`, `blockquote p`, `.author`, `figcaption a` |
| 1.1 | modify | `src/components/Projects.astro` | base `.ink-projects`, base `.ink-project`, `.ink-body`, `.ink-links a`; legacy `h3` and tag `ul` classes |
| 1.1 | create | `tests/section-reflow.test.js` | proof, quote and project tests |
| 1.2 | modify | `src/components/seo-local/ReviewBento.astro` | base `.bento` track |
| 1.2 | modify | `tests/section-reflow.test.js` | bento test |
| 1.3 | modify | `src/components/seo-local/ListingMock.astro` | `.body`, `.rating-row`, `.name`, `.category` |
| 1.3 | modify | `src/components/seo-local/SeoLocalRelated.astro` | link rule `a` |
| 1.3 | modify | `tests/section-reflow.test.js` | listing, related links, accent guard tests |

**Interfaces:** none (CSS and class lists only).

**Data:** none.

**Test plan (TDD order):**

0. Before the tests of task 1.1 (NRD-478 and NRD-484 merged): `pnpm build` and `node scripts/reflow-sweep.mjs`; record in the PR the offenders left, to confirm D7 (`/404` closing and accent headlines no longer listed).
1. Task 1.1, `tests/section-reflow.test.js` first (RED on the current sources): base `.proof` and `.quote` with `minmax(0, 1fr)`, the 768 px `.quote` keeps `minmax(0, 1fr) auto` (SCpage-template-1, SCpage-template-3, AC1); `blockquote p` with `overflow-wrap: break-word`, `.author` and `figcaption a` with `overflow-wrap: anywhere` (SCpage-template-2, SCpage-template-3, AC7); base `.ink-projects` and `.ink-project` with `minmax(0, 1fr)`, the 768 px `.ink-project` keeps its two tracks, `.ink-body` `break-word`, `.ink-links a` `anywhere`, legacy tag `ul` has `flex-wrap` and legacy `h3` has `break-words` (SCpage-template-1, SCpage-template-3, AC1, AC6).
2. Task 1.2 (RED): base `.bento` with `grid-template-columns: minmax(0, 1fr)`, 768 px `repeat(2, minmax(0, 1fr))` and 1024 px `repeat(6, minmax(0, 1fr))` unchanged (SCpage-template-4, SCpage-template-5, AC2).
3. Task 1.3 (RED for the first two): `ListingMock` `.body` `minmax(0, 1fr)`, `.rating-row` `flex-wrap: wrap`, `.name` and `.category` `break-word` (SCpage-template-6, SCpage-template-9, AC3); `SeoLocalRelated` link rule `overflow-wrap: anywhere` and `max-width: 100%` (SCpage-template-7, SCpage-template-9, AC3); regression guard, green from NRD-478: `<em class="tpl-accent">` inside the `tpl-display` element in `SectionHeading.astro` (SCpage-template-8, AC3).
4. Every task closes with `node --test tests/*.test.js`, `pnpm build` and `pnpm check:seo:dist` (AC6). SCpage-template-10 (AC5) and SCpage-template-11 (AC4) are proven by QA.

**Real-browser / e2e checks** (QA, PR head build, `scripts/reflow-sweep.mjs`):

- Full sweep: every non-parked public page OK at 320 and 375 px; only the four `web-para-*-sevilla` and `/seo-para-clinicas-capilares-sevilla/` may overflow (AC5, SCpage-template-10).
- Proof section and cards on `/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/desarrollo-software-medida/`, `/portfolio/`, `/sobre-mi/` (AC1); bento on its 8 pages (AC2); listing mock on `/seo-local-sevilla/`, related links and accent headlines on `/404.html`, `/blog/`, `/inteligencia-artificial/` (AC3).
- AC7: isolated production build with the Places stub (`tests/helpers/isolated-build.mjs` with `places-fetch-stub.mjs`, `CONTEXT=production` and fake credentials, output to a temp dir), then `node scripts/reflow-sweep.mjs --dist <tempdir>/dist`: quote, author and link not among the offenders; screenshot at 320 px.
- Screenshots before/after at 1280 and 375 px with text at 100 % of `/`, `/portfolio/`, `/seo-local-sevilla/`, `/automatizaciones/`, `/404.html`: identical (AC4). Focus ring visible on the related pills and project links when wrapped.

**ADRs relied on:** 0006 (node:test and TDD), 0014 (template section components), 0019 (isolated fixture builds, for AC7).

## Risks / Trade-offs

- The AC3 re-measurement the PO asked for is done in task 1.1 step 0, not before this design, because NRD-478 is not merged; if `/404` or the accent headlines still overflow there, the cause is in NRD-478's files and goes back to the TL (`needs-tech-answer`), not into this change's surface.
- AC5 depends on NRD-478 and NRD-484 being merged and correct; an offender outside the listed components would need a design update.
- `overflow-wrap: anywhere` on flex items can break a word that would fit after wrapping the row; it only applies once the row has no room, and only at 200 %.
- The legacy card keeps its other Tailwind classes; only `flex-wrap gap-y-2` and `break-words` are added.

## UI spec

Scope: a hardening change with no new screen, component, copy or token. The UI contract is two conditions checked on every element below: (a) with text at 200 % at 320 and 375 px, nothing is wider than the viewport and **every word stays visible** (no `text-overflow: ellipsis`, no `white-space: nowrap`, no new `overflow: hidden`, no `display: none`, no line clamp, no smaller font size as a fix); (b) with text at 100 % at 1280 and 375 px, the rendered page is pixel-identical to the base (same content, order, spacing, radius, colors) (AC4). Content order and reading order never change at any width.

Break strategy, in this order of preference (applies to every subsection):

1. Let the container shrink (`minmax(0, 1fr)` tracks, D1-D4) so ordinary words wrap at spaces.
2. `overflow-wrap: break-word` on block text: a word breaks only when it alone is wider than its line.
3. `overflow-wrap: anywhere` only on flex items (author, links, pills, D1, D2, D5), because only it lowers their min-content.
4. Never `word-break: break-all` and never `hyphens: auto`. Assumption: hyphenation is ruled out because a hyphen inside `arkadycelebraciones.es` would read as part of the domain.

Design system reuse: only the tokens these components already use (`--text-strong`, `--text-body`, `--text-secondary`, `--text-muted`, `--hairline`, `--hairline-quiet`, `--card-surface`, `--sky-accent`, `--sky-signal`) and the existing classes `.tpl-display`, `.tpl-accent`, `.tpl-link` (`src/styles/template.css`). No new token, class, component or breakpoint. New component: none.

Responsive (all subsections): base rules (below 768 px) carry the fix; the 768 px and 1024 px rules stay exactly as they are (768 px with text at 200 % is NRD-480). From 320 px to 767 px every section below is one column at the full width of the content area.

States: the components are static, build-time content. The only data-driven element is the review quote in `RealProof` (present only when `getGoogleReviews()` returns data); with no data the quote is absent and the section goes heading, sites note, cards, exactly as today. Loading, empty, error, disabled: n/a.

Copy: no string is added or changed. GEO-ready content: n/a (no content change).

Motion: unchanged; the `ListingMock` scroll-driven fill keeps its `prefers-reduced-motion` and `@supports` guards; the wrap rules add no transition.

### RealProof: proof section and Google review quote (`src/components/seo-local/RealProof.astro`)

- Layout at 320-767 px, top to bottom (unchanged): section heading (`SectionHeading`, `.proof-display`, `max-width: 20ch`), review card `.quote` (when present), sites note, project cards.
- Quote card, text at 200 %: the quote paragraph wraps inside the card padding (1.5rem) and never pushes the card wider; a long word inside a review breaks at the card edge.
- Caption order stays: stars, author, relative time, "Ver todas las reseñas en Google". At 200 % each item wraps to its own line when it does not fit after the previous one; the link, once alone on its line, starts at the left edge (its `margin-left: auto` has no effect on a full line). Assumption: no right alignment is forced for the wrapped link; left alignment keeps a straight reading edge at narrow widths.
- The author name breaks inside itself only if it alone exceeds the line; it stays `--text-strong`, weight 600.
- The link text may span two or more lines; it keeps its underline on every line and the `figcaption a:focus-visible` ring (2px `--sky-signal`, offset 3px). Assumption: a focus outline drawn per line fragment is acceptable for an inline link; no `box-decoration-break` is added.
- At 768 px and up: unchanged two-column quote (`minmax(0, 1fr) auto`), caption as a column.

### Projects: project cards (`src/components/Projects.astro`)

- `ink` variant (`/portfolio/`, `/sobre-mi/`): card order unchanged (screenshot, then body: title, description, tags, links). At 200 % the card stays inside the viewport; the screenshot keeps its 16:9 ratio and scales with the card. Title, description and tags wrap at word boundaries; tag pills keep wrapping by row as today.
- "Visitar <host>" link: with a long host (`arkadycelebraciones.es`) the host may break at any character at the card edge. Each link keeps the `.tpl-link` underline and focus ring (2px `--sky-signal`, offset 4px) on every line fragment; the `sr-only` "(se abre en una pestaña nueva)" text is untouched. The two links stack with the existing 1.25rem gap when they do not fit side by side.
- `legacy` variant (`/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/desarrollo-software-medida/`, `/seo-local-sevilla/`): the title (`text-2xl font-bold`) wraps and breaks a long word at the edge; the tag pills wrap onto further rows with a row gap equal to the existing column gap (`gap-x-2`, `gap-y-2`, 0.5rem), left aligned, original tag order. Each pill stays on one line (tag names are short single words) and keeps its color class and icon. The "Code" / "Preview" buttons (`LinkButton`) are unchanged.
- At 100 % the legacy tag row fits on one line, so no second row appears (AC4).

### ReviewBento: service cards grid (`src/components/seo-local/ReviewBento.astro`)

- At 320-767 px: one column of tiles in source order, gap 1rem, then the caption with its hairline, unchanged.
- With text at 200 % each tile is exactly the column width and its text wraps inside the tile (`BentoTile.astro` is not edited); tiles grow in height, never in width.
- At 768 px (2 columns) and 1024 px (6-column areas): unchanged.

### ListingMock: Google listing mock (`src/components/seo-local/ListingMock.astro`, hero of `/seo-local-sevilla/`)

- Order unchanged: storefront drawing, "Tu negocio", "Categoría principal · Sevilla", rating row, hours row, service chips, photos, checklist, caption "Ejemplo ilustrativo".
- At 200 % the rating row wraps: the five stars stay together on the first line and "Reseñas de clientes" moves to the next line, left aligned, with the existing 0.75rem gap as row gap. Assumption: the stars group is a single flex item and is never split across lines, so the rating still reads as one block of five.
- Name and category wrap and, if a single word exceeds the line, break at the edge; the category keeps the "·" separator inline (no forced line break).
- The card keeps its `overflow: hidden` for the rounded corners, but no text may reach the clipped edge: every line from name to caption is fully visible inside the body padding (1.1rem / 1.25rem) at 320 px with text at 200 %.
- `aria-hidden` on the rating row and `aria-label="Ficha de Google de ejemplo"` on the figure stay as they are.

### SeoLocalRelated: related-page pills (`src/components/seo-local/SeoLocalRelated.astro`, also in the post layout)

- Order unchanged: label ("Sigue leyendo" or the page's label), then the pills in source order, wrapping by row.
- A pill that fits renders exactly as today. A pill whose text cannot fit the row at 200 % (e.g. "Automatizaciones") becomes at most the row width and its text breaks inside the pill onto a second line, left aligned, keeping its padding (0.3rem 0.85rem), 1px `--hairline` border and colors.
- Corner shape of a two-line pill. Assumption: the radius is expressed so a single-line pill still renders as the full capsule it is today while a two-line pill becomes a rounded rectangle, instead of a stadium whose semicircular ends cut into its first and last characters (for example `border-radius: 1.25em`, which at the pill's 0.9rem size still exceeds half the single-line height, so 100 % is unchanged). If the Tech Lead keeps `9999px`, the developer confirms at 320 px with text at 200 % that no glyph of a wrapped pill sits outside the curved border.
- Hover (`--sky-signal` border, `--sky-accent` text, 0.2s) and focus (2px `--sky-signal` outline, offset 3px) apply to the whole pill box, wrapped or not; the outline must not be clipped by the `nav` or the viewport edge.

### Accent headlines and `/404` closing (no change here)

- `em.tpl-accent` stays inside `.tpl-display` (`SectionHeading.astro:32`); its break behavior comes from NRD-478 D1, and the `/404` closing from NRD-478 D2. Nothing new is specified for them; QA checks them per D7.

### Accessibility hand-off

- Focus order is DOM order and does not change: in `RealProof` the reviews link comes before the project links; in `SeoLocalRelated` the pills follow source order.
- No icon-only control is added; accessible names are unchanged (visible link text plus the existing `sr-only` suffix on new-tab links).
- No async result, so no live-region announcement.
- No element may get its own horizontal scroll container as a workaround (WCAG 1.4.4 and 1.4.10).
