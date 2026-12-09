## Context

Story [NRD-485](https://nuriaromerodev.atlassian.net/browse/NRD-485), M1 (epic NRD-2), Sprint 33, branch `feat/NRD-485-cards-text-zoom-reflow` cut from `develop` (1f36567). Last of the series NRD-478 → NRD-484 → NRD-485; **blocked by NRD-478 and NRD-484**: development starts after both are merged into `develop` and this branch is updated from it.

**Series and edit surfaces.** This change edits no file of NRD-478 (`template.css`, `SeoLocalHero`, `SeoLocalClosing`, `PageUpdated`, `BookingButton`, `scripts/reflow-sweep.mjs`) or NRD-484 (`LegalLayout`, `contacto.astro`, `BlogPostLayout`), with one exception decided after NRD-478 was merged: the `.hero-subtitle` rule of `SeoLocalHero` (D10). It depends on NRD-478 D1 (break rule on `.tpl-display`, which carries `em.tpl-accent`), NRD-478 D2 (closing grid, the `/404` closing) and the sweep (QA and AC5), and on NRD-484 for the content text that the AC5 whole-page sweep includes.

**Re-measurement note (PO, refinement P4).** The PO asked to re-measure AC3 (`/404`, `/blog/`, `/inteligencia-artificial/`) with NRD-478 done before this design. NRD-478 is not merged yet, so the re-measurement is done by reasoning on NRD-478's design, and repeated in the real browser as the first step of task 1.1: the accent headlines and the `/404` closing are expected to pass with NRD-478 alone (D7), which is why they get no code here. If they pass, the PO may review the points (size note in the tracker summary).

Code as it stands (`develop` 1f36567):

- `src/components/seo-local/RealProof.astro:61-65`: `.proof { display: grid }` with no columns, so the implicit `auto` track is at least the min-content of its widest item; `:72-80` `.quote { display: grid }` with no base columns (`:146-151` sets `minmax(0, 1fr) auto` from 768 px); `:86-92` quote text; `:94-101` `figcaption` wrapping flex with `.author` (`:119-122`) and the reviews link (`:124-128`, `margin-left: auto`). The quote renders only when `getGoogleReviews()` returns data, i.e. only in the Netlify production build (`src/lib/google-reviews.ts:79-80`); `tests/helpers/places-fetch-stub.mjs` + `tests/helpers/isolated-build.mjs` (ADR 0019) produce an isolated production build with a sample review.
- `src/components/Projects.astro`: `ink` variant (`/portfolio/`, `/sobre-mi/`): `:230-233` `.ink-projects { display: grid }` and `:235-242` `.ink-project { display: grid }`, no base columns (`:300-315` sets them from 768 px); `:260-274` body title and text; `:293-298` `.ink-links` wrapping flex with "Visitar <host>" links (`arkadycelebraciones.es` is one long token). `legacy` variant (default of `RealProof`: `/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/desarrollo-software-medida/`, `/seo-local-sevilla/`): `:186` title `text-2xl font-bold`, `:188` tag list `flex flex-row mb-2 gap-x-2` with no wrap.
- `src/components/seo-local/ReviewBento.astro:61-65`: `.bento { grid-template-columns: 1fr }`; `1fr` is `minmax(auto, 1fr)`, so the track cannot go below the min-content of a tile. `:67-82` sets 768 and 1024 px tracks with `minmax(0, 1fr)`. Used on `/`, `/automatizaciones/`, `/desarrollo-software-medida/`, `/inteligencia-artificial/`, `/seo-para-ia/`, `/seo-local-sevilla/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/`.
- `src/components/seo-local/ListingMock.astro:95-99` `.body { display: grid }`, no columns; `:101-113` `.name`, `.category`; `:121-127` `.rating-row` flex without wrap (five stars plus "Reseñas de clientes"). `.listing` has `overflow: hidden`, so at 200 % its content is clipped rather than read in full.
- `src/components/seo-local/SeoLocalRelated.astro:54-65`: each link is an `inline-block` pill inside wrapping flex rows; a long word ("Automatizaciones" at 0.9rem with text at 200 %) plus padding exceeds 288 px.
- **AC5 sweep after tasks 1.1-1.3 (2026-12-09, build of c6509e6, developer question on NRD-485).** Non-parked pages still overflowing at 320 px with text at 200 %: `/` 333, `/automatizaciones/` 372, `/diseno-web-sevilla/` 330, `/inteligencia-artificial/` 334, `/seo-local-sevilla/` 333, `/seo-para-ia/` 361, `/tienda-online-sevilla/` 377, `/sobre-mi/` 484; at 375 px `/sobre-mi/` 484 and `/tienda-online-sevilla/` 377. TL diagnosis (outermost overflowing element per page, `#mobile-menu` ignored, plus a bisection by hiding subtrees): the same two causes as D1-D5 in components outside the first scope:
  - `src/components/seo-local/SeoLocalPlans.astro:98-109` `.plan` is a column flex box with `align-items: flex-start`, so `.plan-head` (`:128-133`) and the plan `ul` (`:159-167`, grid with an `auto` track; `li` at `:169`) size to their content; `h3` (`:135-140`) and `li > span` are flex items with `min-width: auto` (longest word).
  - `src/components/tienda-online/StoreScope.astro:85-88` `.scope-grid` and `:98-105` `ul` are grids with `auto` tracks; `li > span` (`:107-113`) is a flex item.
  - `src/components/seo-local/SeoLocalFaq.astro:106-118` `summary` is a flex row; `.question` has no rule, so its longest word pushes the `flex: none` `.indicator` (`:129-134`) out of the viewport.
  - `src/components/seo-local/SeoLocalAgencia.astro:41-45` `.agencia`, `src/components/seo-local/SeoLocalProcess.astro:104-107` `.process-grid` and `:135-138` `.steps`: grids with no base columns.
  - `src/components/seo-local/BentoTile.astro:92-94` `.tile .tile-link`: the link "Automatizaciones" does not break inside the tile.
  - `src/pages/sobre-mi.astro:223-228` `.career-list li { grid-template-columns: 6.5rem minmax(0, 1fr) }`: at 200 % the year track takes 208 px and leaves the role track 50-70 px, so a role word overflows its track. The box stays inside, only its text does not, which is why the sweep lists no element; page width = role track start + longest role word = 484 at both widths. The closed `#mobile-menu` (fixed, translated off canvas) does not widen the page; it only fills the sweep's top-5 offender list.
- **AC5 sweep after tasks 1.4-1.5 (2026-12-09, build of 8622052, developer question on NRD-485).** Every non-parked page fits at 320 and 375 px except `/sobre-mi/` at 320 px (page 327/320). TL probe on the same build (computed widths, text at 200 %): the content area is 32-288 px (`main` `px-4` = 32 px); `.hero`, `.hero-copy`, `.hero-display` and `.hero-actions` are 256 px wide and inside it; `p.hero-subtitle` (`src/components/seo-local/SeoLocalHero.astro:64-70`, 1.125rem = 36 px, `overflow-wrap: normal`) has scrollWidth 295 because its longest word, "automatizaciones" in the `/sobre-mi/` subtitle (`src/pages/sobre-mi.astro:96`), is 295 px wide: 32 + 295 = 327. The parents report the same scrollWidth only because they contain it. `div.hero-visual` (scrollWidth 288) is its sky halo `::before` (`inset: -25% -1rem`, `:103-114`), which ends exactly at the viewport edge and does not widen the page. The same gap is latent on `/seo-local-sevilla/` ("posicionamiento", 275 px in a 256 px line, still inside the 32 px padding, so the page fits). NRD-478 D1 gave `overflow-wrap: break-word` to `.tpl-kw`, `.tpl-display` and `.tpl-answer` but not to the hero subtitle, which carries none of those classes; NRD-478 is merged and closed.
- Pattern: `tests/footer-reflow.test.js`, `tests/tienda-online-template.test.js:50` (asserting `minmax(0, 1fr)` in a component rule).

## Goals / Non-Goals

**Goals:** proof section, review quote, project cards, bento tiles, listing mock, related links, pricing plans, store scope, FAQ questions, comparison, process, the about career list and the template hero subtitle fit 320 and 375 px with text at 200 %; nothing moves at 100 %; with NRD-478 and NRD-484, every non-parked public page fits (AC5).

**Non-Goals:** `BentoTile.astro` beyond its link rule, `SeoLocalHero.astro` beyond its subtitle rule, the reflow sweep tool, the template typography and closing (NRD-478), long content text (NRD-484), parked pages (NRD-486), 768 px (NRD-480), any change to proof content.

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

### D8 Plans, store scope and FAQ: shrinkable tracks and flex text items

The plan cards keep their column flex layout and `flex-start` alignment (the booking button and badge rely on it); `.plan-head` gets `max-width: 100%` so it cannot outgrow the card, the plan `h3` gets `min-width: 0` so it can shrink within the head row and break with the `overflow-wrap: break-word` it inherits from `.plan`, the plan `ul` gets `grid-template-columns: minmax(0, 1fr)` and a new `li > span { min-width: 0 }` rule lets the item text shrink beside its check icon. `StoreScope` gets the same: base `.scope-grid` `minmax(0, 1fr)` plus `overflow-wrap: break-word` (768 px keeps `repeat(2, minmax(0, 1fr))`), `ul` `minmax(0, 1fr)`, `li > span { min-width: 0 }`. `SeoLocalFaq` gets a `.question { min-width: 0; overflow-wrap: break-word }` rule so the question shrinks and the indicator stays in the row. `min-width: 0` plus `break-word` is preferred to `overflow-wrap: anywhere` here because these items are plain text that should break only when a word alone exceeds its line.

### D9 Comparison, process, tile link and about career list

`.agencia` and `.process-grid` get the explicit base column `minmax(0, 1fr)` and `overflow-wrap: break-word` (inherited by headings, list text, step text and the portrait caption); `.steps` gets `minmax(0, 1fr)`; the 1024 px tracks stay. `BentoTile` gets only `overflow-wrap: break-word` on `.tile .tile-link` (D3 still holds for the tile layout). The about career row becomes a wrapping flex row (`display: flex; flex-wrap: wrap; gap: 0.25rem 1rem`), year `flex: 0 0 6.5rem`, role `flex: 1 1 10rem; min-width: 0; overflow-wrap: break-word`: at 100 % the role keeps its place beside the year (about 191 px left at 375 px, more than its 160 px basis), at 200 % it moves below the year at full width. A grid cannot express "move below when it does not fit" without a media query, and text zoom does not trigger one. Edit surface: these files are not NRD-478 or NRD-484 files; `src/pages/sobre-mi.astro` is edited in its `<style>` only.

### D10 The hero subtitle breaks a word that does not fit its line

The base `.hero-subtitle` rule in `SeoLocalHero.astro` gets `overflow-wrap: break-word`, the same declaration NRD-478 D1 gives the other template text classes; nothing else in the hero changes (grid, display, actions and the visual halo already fit). It goes in this story, not in an NRD-478 follow-up: AC5 is this story's criterion ("esta historia y las dos que la bloquean"), D7 sends any offender left in a non-parked page back to this design, NRD-478 is merged so there is no concurrent edit, and a separate story would leave AC5 blocked on new work for a one-line rule. The rule is placed on the component (where the subtitle is styled) rather than in `template.css`, so NRD-478's shared rule and its test stay as they are. `break-word` acts only when a word alone is wider than its line, so at 100 % (the longest subtitle word is about 150 px in a 288 px line at 320 px) nothing moves; it also fixes the latent overflow of the subtitle on `/seo-local-sevilla/` and every other hero page.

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
| 1.4 | modify | `src/components/seo-local/SeoLocalPlans.astro` | `.plan-head`, `h3`, `ul`, new `li > span` |
| 1.4 | modify | `src/components/tienda-online/StoreScope.astro` | base `.scope-grid`, `ul`, new `li > span` |
| 1.4 | modify | `src/components/seo-local/SeoLocalFaq.astro` | new `.question` |
| 1.4 | modify | `tests/section-reflow.test.js` | plans, scope and FAQ tests |
| 1.5 | modify | `src/components/seo-local/SeoLocalAgencia.astro` | base `.agencia` |
| 1.5 | modify | `src/components/seo-local/SeoLocalProcess.astro` | base `.process-grid`, `.steps` |
| 1.5 | modify | `src/components/seo-local/BentoTile.astro` | `.tile .tile-link` |
| 1.5 | modify | `src/pages/sobre-mi.astro` | `.career-list li`, `.career-year`, `.career-role` |
| 1.5 | modify | `tests/section-reflow.test.js` | comparison, process, tile link and career list tests |
| 1.6 | modify | `src/components/seo-local/SeoLocalHero.astro` | base `.hero-subtitle` |
| 1.6 | modify | `tests/section-reflow.test.js` | hero subtitle test (new reader for `SeoLocalHero.astro`) |

**Interfaces:** none (CSS and class lists only).

**Data:** none.

**Test plan (TDD order):**

0. Before the tests of task 1.1 (NRD-478 and NRD-484 merged): `pnpm build` and `node scripts/reflow-sweep.mjs`; record in the PR the offenders left, to confirm D7 (`/404` closing and accent headlines no longer listed).
1. Task 1.1, `tests/section-reflow.test.js` first (RED on the current sources): base `.proof` and `.quote` with `minmax(0, 1fr)`, the 768 px `.quote` keeps `minmax(0, 1fr) auto` (SCpage-template-1, SCpage-template-3, AC1); `blockquote p` with `overflow-wrap: break-word`, `.author` and `figcaption a` with `overflow-wrap: anywhere` (SCpage-template-2, SCpage-template-3, AC7); base `.ink-projects` and `.ink-project` with `minmax(0, 1fr)`, the 768 px `.ink-project` keeps its two tracks, `.ink-body` `break-word`, `.ink-links a` `anywhere`, legacy tag `ul` has `flex-wrap` and legacy `h3` has `break-words` (SCpage-template-1, SCpage-template-3, AC1, AC6).
2. Task 1.2 (RED): base `.bento` with `grid-template-columns: minmax(0, 1fr)`, 768 px `repeat(2, minmax(0, 1fr))` and 1024 px `repeat(6, minmax(0, 1fr))` unchanged (SCpage-template-4, SCpage-template-5, AC2).
3. Task 1.3 (RED for the first two): `ListingMock` `.body` `minmax(0, 1fr)`, `.rating-row` `flex-wrap: wrap`, `.name` and `.category` `break-word` (SCpage-template-6, SCpage-template-9, AC3); `SeoLocalRelated` link rule `overflow-wrap: anywhere` and `max-width: 100%` (SCpage-template-7, SCpage-template-9, AC3); regression guard, green from NRD-478: `<em class="tpl-accent">` inside the `tpl-display` element in `SectionHeading.astro` (SCpage-template-8, AC3).
4. Task 1.4 (RED): `SeoLocalPlans` `.plan-head` `max-width: 100%`, `h3` `min-width: 0`, `ul` `minmax(0, 1fr)`, `li > span` `min-width: 0`; `StoreScope` base `.scope-grid` `minmax(0, 1fr)` and `break-word` with the 768 px track unchanged, `ul` `minmax(0, 1fr)`, `li > span` `min-width: 0`; `SeoLocalFaq` `.question` `min-width: 0` and `break-word` (SCpage-template-12, SCpage-template-13, AC5, AC6).
5. Task 1.5 (RED): `SeoLocalAgencia` base `.agencia` `minmax(0, 1fr)` and `break-word`, 1024 px tracks unchanged; `SeoLocalProcess` base `.process-grid` `minmax(0, 1fr)` and `break-word`, `.steps` `minmax(0, 1fr)`, 1024 px tracks unchanged; `BentoTile` `.tile .tile-link` `break-word`; `sobre-mi.astro` `.career-list li` `flex-wrap: wrap`, `.career-role` `min-width: 0` and `break-word` (SCpage-template-14, SCpage-template-15, AC5, AC6); the test file gains a reader for `src/pages/` next to the components reader. Then the full sweep closes AC5 (SCpage-template-10).
6. Task 1.6 (RED): `tests/section-reflow.test.js` reads `seo-local/SeoLocalHero.astro` and asserts that the base `.hero-subtitle` rule (outside any media query) sets `overflow-wrap: break-word` and not `anywhere`, and that the base `.hero` keeps `grid-template-columns: minmax(0, 1fr)` (SCpage-template-17, AC5, AC6). Then `pnpm build` and the full sweep: `/sobre-mi/` OK at 320 px and every non-parked page OK at 320 and 375 px closes AC5 (SCpage-template-16, SCpage-template-10).
7. Every task closes with `node --test tests/*.test.js`, `pnpm build` and `pnpm check:seo:dist` (AC6). SCpage-template-10 (AC5) and SCpage-template-11 (AC4) are proven by QA.

**Real-browser / e2e checks** (QA, PR head build, `scripts/reflow-sweep.mjs`):

- Full sweep at the head of task 1.6: every non-parked public page OK at 320 and 375 px; only the four `web-para-*-sevilla` and `/seo-para-clinicas-capilares-sevilla/` may overflow (AC5, SCpage-template-10).
- Proof section and cards on `/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/desarrollo-software-medida/`, `/portfolio/`, `/sobre-mi/` (AC1); bento on its 8 pages (AC2); listing mock on `/seo-local-sevilla/`, related links and accent headlines on `/404.html`, `/blog/`, `/inteligencia-artificial/` (AC3).
- AC7: isolated production build with the Places stub (`tests/helpers/isolated-build.mjs` with `places-fetch-stub.mjs`, `CONTEXT=production` and fake credentials, output to a temp dir), then `node scripts/reflow-sweep.mjs --dist <tempdir>/dist`: quote, author and link not among the offenders; screenshot at 320 px.
- Plans, scope and FAQ on `/`, `/automatizaciones/`, `/diseno-web-sevilla/`, `/inteligencia-artificial/`, `/seo-local-sevilla/`, `/tienda-online-sevilla/` (SCpage-template-12); comparison, process, tile link and career list on `/`, `/automatizaciones/`, `/seo-para-ia/`, `/sobre-mi/` (SCpage-template-14). The sweep's offender list is filled by the closed `#mobile-menu`; the page width column is what decides.
- Screenshots before/after at 1280 and 375 px with text at 100 % of `/`, `/portfolio/`, `/seo-local-sevilla/`, `/automatizaciones/`, `/404.html`, `/tienda-online-sevilla/`, `/seo-para-ia/`, `/sobre-mi/`: identical (AC4); on `/sobre-mi/` every career role stays beside its year. Hero subtitle (D10): `/sobre-mi/` at 320 px with text at 200 % reads "automatizaciones" in full inside the content area, broken at the edge (SCpage-template-16); hero screenshots at 100 % unchanged on `/sobre-mi/` and `/seo-local-sevilla/`. Focus ring visible on the related pills and project links when wrapped.

**ADRs relied on:** 0006 (node:test and TDD), 0014 (template section components), 0019 (isolated fixture builds, for AC7).

## Risks / Trade-offs

- The AC3 re-measurement the PO asked for is done in task 1.1 step 0, not before this design, because NRD-478 is not merged; if `/404` or the accent headlines still overflow there, the cause is in NRD-478's files and goes back to the TL (`needs-tech-answer`), not into this change's surface.
- AC5 depends on NRD-478 and NRD-484 being merged and correct; an offender outside the listed components would need a design update. The first such update (D8, D9) came from the sweep after task 1.3.
- D9 changes the career row from grid to wrapping flex: if a role longer than today's needs more than its 160 px basis at 100 %, it moves below the year at 375 px. Today's roles fit; QA compares `/sobre-mi/` at 375 px.
- D10 edits `SeoLocalHero.astro`, an NRD-478 file used by 14 pages; the single declaration only acts on a word longer than its line, and QA compares the hero screenshots at 100 %. A future subtitle with a longer word is covered by the same rule.
- The sweep's top-5 offender list hides real offenders behind the off-canvas `#mobile-menu`; improving the tool (NRD-478's file) is left out of this story and noted for the PO as a possible follow-up.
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

### Tasks 1.4 and 1.5: shared rules (D8, D9)

- The scope contract above (a) and (b), the break strategy, design system reuse, responsive, states, copy and motion paragraphs apply unchanged to every subsection below. No string, token, class, component or breakpoint is added; New component: none.
- Break strategy for these surfaces: step 1 (shrinkable `minmax(0, 1fr)` tracks) plus, for flex text items beside a fixed icon or indicator, `min-width: 0` with `overflow-wrap: break-word` (D8) instead of `anywhere`. A word breaks inside itself only when it alone is wider than its line; ordinary text wraps at spaces.
- Fixed-size decorations never shrink, wrap away or disappear: check and dash icons (1.1rem), the FAQ indicator (1.5rem), timeline dots, the "Recomendado" badge. They keep their size and their place relative to the text they mark.
- Pages and screenshots: QA checks these surfaces on `/`, `/automatizaciones/`, `/diseno-web-sevilla/`, `/inteligencia-artificial/`, `/seo-local-sevilla/`, `/seo-para-ia/`, `/tienda-online-sevilla/`, `/sobre-mi/` (D8, D9 real-browser list); at 100 % the 1280 and 375 px screenshots are identical to the base.

### SeoLocalPlans: pricing plan cards (`src/components/seo-local/SeoLocalPlans.astro`)

- Card order unchanged: head (plan name, then "Recomendado" badge when present), price, included list, plan note, booking button. Cards keep `align-items: flex-start`, the 1.25rem radius, 1.5rem padding, `--hairline` / `--yellow-recommend` borders and surfaces.
- Head row at 200 %: the head is never wider than the card. The plan name wraps at spaces and, if one word alone exceeds the card, breaks at the card edge. When the badge does not fit after the name it moves to the next line, left aligned, with the existing 0.5rem row gap; the badge text itself stays on one line ("Recomendado" fits at 200 % at 320 px) and keeps its capsule shape.
- Price (`.price`, 1.75rem): wraps at its spaces (for example between amount and "€/mes") inside the card; no part leaves the card.
- Included list: the list is the card's full content width (the top hairline spans it). Each item keeps its check icon at the left, top-aligned with the first line of its text (existing `margin-top: 0.2rem`); the text wraps beside the icon, continuation lines align with the first line's text, never under the icon.
- Booking button: unchanged from NRD-478 (`.plan-cta` stretch below 768 px); it is not edited here.
- At 768 and 1024 px (two columns, three-plan rules, the recommended lift): unchanged.
- The existing `white-space: nowrap` on `.plans-lede strong` is out of this change's surface and stays; it is not a measured offender. Assumption: the lede's bold fragments are short (prices) and fit the line at 200 %; if the sweep lists the lede, it goes back to the TL per D7.

### StoreScope: store scope columns (`src/components/tienda-online/StoreScope.astro`, `/tienda-online-sevilla/`)

- Order unchanged: "Incluido en las tres opciones" with its list, "Se presupuesta aparte" with its list, then the note. Below 768 px the two columns stack in that order at full width with the existing 1.5rem row gap; at 768 px they sit side by side as today.
- Column headings (`h3`, 1.125rem) wrap at spaces and break a lone long word at the edge.
- List items: same behavior as the plan list: check (`--sky-signal`) or dash (`--text-muted`) icon at the left, top-aligned with the first line, text wrapping beside it with a straight left text edge.
- Inline "aparte" links (`.scope-link`) stay inline inside their item text, wrap with it across lines and keep the underline (`--sky-signal` at 0.7, offset 0.3em) on every line fragment and the focus ring (2px `--sky-signal`, offset 4px). Assumption: as with the review link, a per-fragment outline is acceptable; no `box-decoration-break`.
- The note keeps `max-width: 65ch` and wraps at word boundaries.

### SeoLocalFaq: FAQ questions (`src/components/seo-local/SeoLocalFaq.astro`)

- Each `summary` stays one flex row: question at the left, the "+"/"−" indicator at the right edge of the row, 1rem gap between them, at every text size. At 200 % the question wraps onto as many lines as it needs within the space left by the indicator; the indicator never leaves the row or the viewport and never moves under the question.
- Indicator vertical position: stays vertically centered against the whole question block (the existing `align-items: center`). Assumption: no change to first-line alignment, because that would move the indicator on two-line questions that already exist at 100 % on mobile and break condition (b).
- The whole summary row stays the click and tap target, with its focus ring (2px `--sky-signal`, offset 2px, 0.5rem radius) drawn around the full wrapped row.
- Opened answers (`.answer`, `max-width: 65ch`) and their "·"-separated `.tpl-link` links wrap at word boundaries as today; they are not edited.
- Intro column (heading, answer, lede, booking button) is not edited.

### SeoLocalAgencia: agency vs consultant comparison (`src/components/seo-local/SeoLocalAgencia.astro`)

- Order unchanged: section heading (`.agencia-display`, `max-width: 20ch`), answer, comparison list (hairline-separated items, each with its bold lead and its text), then the optional "more" link.
- Below 1024 px: one column at the full content width. At 200 % every line of heading, bold lead, item text and link wraps inside it; a lone long word breaks at the edge. Item paragraphs keep `max-width: 65ch`, so at 100 % nothing moves.
- The bold lead stays inline before its text (no forced line break after it).
- `.agencia-link` keeps its underline on every line fragment, `--sky-accent` hover and focus ring (2px `--sky-signal`, offset 4px).
- At 1024 px and up: unchanged two-column layout (`0.8fr` / `1.2fr`).

### SeoLocalProcess: process timeline and portrait (`src/components/seo-local/SeoLocalProcess.astro`)

- Order unchanged: heading, answer, byline (when present), then the grid: portrait card (when `portrait`), then steps (timeline, then the `aside` slot, e.g. the career list on `/sobre-mi/`).
- Below 1024 px: grid and steps are one column at the full content width. At 200 % the portrait card stays inside it: the image keeps its aspect ratio and `max-width: 20rem`, centered; the caption ("Nuria Romero, ...") wraps under the image inside the card padding.
- Timeline: the vertical line and the dots keep their position in the 1.75rem left gutter; each step title (`h3`) and text wrap within the column to the right of the gutter, never under a dot. The dot stays aligned with the first line of its title (`top: 0.45rem`). Assumption: at 200 % the dot is not re-centered on the larger first line; the offset is rem-based and scales with the text, so it stays on the first line.
- The byline sits outside `.process-grid` and is not edited.
- At 1024 px and up: unchanged (`minmax(0, 20rem) minmax(0, 1fr)`, or one column without portrait).

### BentoTile: tile link (`src/components/seo-local/BentoTile.astro`)

- Only the tile link changes. Its link (`.tpl-link`, e.g. "Automatizaciones", "Inteligencia artificial") wraps at spaces and, when one word alone is wider than the tile, breaks inside the word at the tile's inner edge; it never pushes the tile or the bento wider.
- The link keeps its place after the tile text, the `.tpl-link` underline on every line fragment and its focus ring (`src/styles/template.css`), fully visible inside the tile's 1rem padding (below 768 px).
- Required outcome for both layouts: stacked tiles and the `layout="row"` tile (area `f`, which carries a link on `/`: "Inteligencia artificial") keep every word of title, text and link inside the tile at 320 px with text at 200 %. In the row tile below 768 px the text sits in `.tile-text`, a grid with an implicit `auto` track; see open question in the report.
- Tile art (`svg`) and the other tile rules: unchanged.

### About page career list (`src/pages/sobre-mi.astro`, `<style>` only)

- Content and order unchanged: heading "Mi recorrido", five rows (year, role) from "2014" to "Desde 2025", hairline (`--hairline-quiet`) between rows, then the career note.
- Text at 100 % (320 to 1280 px): each role sits to the right of its year, the year column 6.5rem wide, 1rem between them, text top-aligned, exactly as today (condition (b)). The role wraps onto further lines beside the year, never under it.
- Text at 200 %: when the role no longer fits beside the year, it moves to its own line below the year, starting at the left edge, full width, with 0.25rem between year and role; the row keeps its 0.6rem vertical padding and its top hairline. The year stays on one line ("Desde 2025" fits its 6.5rem column at 200 %). A long word in a role breaks at the edge only if it alone exceeds the line.
- The decision of "beside or below" is per row; rows may differ at the same width. Assumption: mixed rows at 200 % are acceptable because each row stays readable as year then role.
- Year styling (`--text-strong`, 650, tabular numbers) and role styling (`--text-secondary`, 0.975rem, line-height 1.5) unchanged. The page's other styles (`.portrait`, `.career`, `.career-note`) are not edited.

### Accessibility hand-off

- Focus order is DOM order and does not change: in `RealProof` the reviews link comes before the project links; in `SeoLocalRelated` the pills follow source order.
- No icon-only control is added; accessible names are unchanged (visible link text plus the existing `sr-only` suffix on new-tab links).
- No async result, so no live-region announcement.
- No element may get its own horizontal scroll container as a workaround (WCAG 1.4.4 and 1.4.10).
- Tasks 1.4 and 1.5: focus order stays DOM order (plan booking buttons in card order, scope links in item order, FAQ summaries in question order, the comparison link after the list, tile links in tile order). FAQ `summary` keeps its native disclosure semantics; the indicator stays `aria-hidden`. The career list keeps its `<ol>` with year before role in the DOM, so the reading order matches the visual order whether the role sits beside or below the year. Icons stay `aria-hidden` and `focusable="false"`.
