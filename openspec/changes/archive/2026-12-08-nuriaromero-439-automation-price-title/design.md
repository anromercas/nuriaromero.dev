## Context

Story [NRD-439](https://nuriaromerodev.atlassian.net/browse/NRD-439), M3 (epic NRD-4), Sprint 33, branch `feat/NRD-439-automation-price-title` cut from `develop` (8fbe713). Last of the chain NRD-432 -> NRD-435 -> NRD-439. **Blocked by NRD-435**, and built on the price-source pattern of NRD-432 (`openspec/changes/nuriaromero-432-store-price-title/design.md`: D1 title interpolated from the price constant, D2 tests read SEO blocks by module import, D3 the `PRICE_TITLES` unit table with its optional `suffix` and the `PRICE_TITLE_PAGES` build table) as extended by NRD-435 (`nuriaromero-435-software-price-title`, exported price constant). Development starts after NRD-435 is merged into `develop` and the branch is rebased on it.

Code as it stands:

- `src/data/services.ts:290-297`: `automatizaciones.seo.title` "Automatización de procesos en Sevilla para negocios | n8n y Make" (64 chars); `description` "... desde 149 euros. Más de 10 años de experiencia." (price typed); `:359-360` `pricing.from: "149 €"` (typed). No constant exists for this service (`LANDING_FROM` is also "149 €" but belongs to web design).
- The price block renders `desde ${automatizaciones.pricing.from}` in `src/pages/automatizaciones.astro` (pinned by `tests/automatizaciones-template.test.js:175-184`, which also asserts `pricing.from === "149 €"`).
- `tests/automatizaciones-intent.test.js:21-42` slices the `automatizaciones` block of the source file and reads title, description and h1 with double-quote regexes (breaks on a template literal); `:72-73` asserts `pricing: { from: "149 €"` in the source. `tests/seo-meta-titles.test.js:64-90` freezes the old title.
- Intent row `src/data/seo-intents.ts:122-133`: `titleSignal` and `descriptionSignal` "Automatización de procesos en Sevilla". Living spec `automatizaciones-page`: intent placement (title, description, H1) and "The only plan is the published price" (one `Offer` with price "149"), both unchanged.

## Goals / Non-Goals

**Goals:** one constant for the automation price feeding `pricing.from`, title and description; price in the title; one row in each of NRD-432's tables.

**Non-Goals:** price, H1, hero, plan includes, `public/llms.txt` (no automation price listed), rank-tracking config.

## Decisions

### D1 AUTOMATION_FROM next to the other price constants

Add `export const AUTOMATION_FROM = "149 €"` beside `LANDING_FROM`/`SOFTWARE_FROM`/`AI_FROM` at the top of `src/data/services.ts`, with a one-line English comment like its neighbours. `automatizaciones.pricing.from` reads it, so the `Offer` (parsed from `pricing.from` in `src/lib/schema.ts`) and the price block follow it. It stays separate from `LANDING_FROM`: equal today, different products.

### D2 Title and description interpolate the constant

Title: `Automatización de procesos en Sevilla desde ${AUTOMATION_FROM} | n8n y Make` (62 chars; "para negocios" leaves the title to make room, the tools suffix stays as the page's differentiator). Description: `Automatización de procesos en Sevilla con n8n y Make: facturas, citas e informes que se hacen solos, desde ${AUTOMATION_FROM}. Más de 10 años de experiencia.` (144 chars). Both keep the intent row signals. "desde" before the price in the title and the existing "desde" of the price block cover AC3.

### D3 Tests move to module import and to the shared tables

`tests/automatizaciones-intent.test.js` imports `automatizaciones` and `AUTOMATION_FROM` instead of slicing the source, keeps its term, length and experience assertions, and replaces the typed-price assertion with: `pricing.from === AUTOMATION_FROM` and no `149` in the source block of `automatizaciones`. `tests/automatizaciones-template.test.js:184` compares with `AUTOMATION_FROM`. `PRICE_TITLES` gets `{ name: "automatizaciones", page: automatizaciones, phrase: "Automatización de procesos en Sevilla", from: AUTOMATION_FROM, suffix: " | n8n y Make" }` and `automatizaciones` leaves the frozen-title list; `PRICE_TITLE_PAGES` gets `{ route: "/automatizaciones/", from: AUTOMATION_FROM }`.

**Files** (layer `app`):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | modify | `src/data/services.ts` | `export const AUTOMATION_FROM`; `automatizaciones.seo.title`, `.description`, `.pricing.from` |
| 1.1 | modify | `tests/seo-meta-titles.test.js` | `PRICE_TITLES` row; frozen list without `automatizaciones` |
| 1.1 | modify | `tests/automatizaciones-intent.test.js` | module import; price-from-constant test |
| 1.1 | modify | `tests/automatizaciones-template.test.js` | `pricing.from` compared with `AUTOMATION_FROM` |
| 1.1 | modify | `scripts/check-seo-02.mjs` | `PRICE_TITLE_PAGES` row |

**Interfaces.**

```ts
// src/data/services.ts
export const AUTOMATION_FROM = "149 €"
```

**Data.** No schema, storage or settings change; freshness sources of the page already include `services.ts` (ADR 0017).

**Test plan (TDD order).**

1. RED: `PRICE_TITLES` row (AC1; SCautomatizaciones-page-1) and the new assertions in `tests/automatizaciones-intent.test.js` (no typed `149` in the block, `pricing.from`, title and description contain `AUTOMATION_FROM`: AC2; SCautomatizaciones-page-3); `node --test tests/seo-meta-titles.test.js tests/automatizaciones-intent.test.js` fails on the current code.
2. GREEN: D1 and D2 in `services.ts`; `tests/automatizaciones-template.test.js:184` reads the constant (the existing "desde ${automatizaciones.pricing.from}" assertion covers AC3; SCautomatizaciones-page-5).
3. Build check: `PRICE_TITLE_PAGES` row (AC1, AC2; SCautomatizaciones-page-2, SCautomatizaciones-page-4); `pnpm build && node scripts/check-seo-02.mjs`.
4. Full: `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist` (AC4 through the existing H1, single-Offer "149" and no-promise guards; SCautomatizaciones-page-6; AC5; SCautomatizaciones-page-7).

**Real-browser / e2e checks (QA).** On the dev server, `/automatizaciones/`: tab title "Automatización de procesos en Sevilla desde 149 € | n8n y Make | Nuria Romero"; view source: `og:title` without the brand suffix, meta description per D2, one `Offer` at 149 EUR; the price block still reads "desde 149 €"; `<main>` otherwise unchanged.

**GEO page quality.** Brand only through the suffix (ADR 0016); no keyword stuffing; freshness unchanged; no `Organization`, `sameAs` or AI discovery change.

**ADRs relied on.** 0003, 0004, 0012, 0016, 0017; pattern of NRD-432 and NRD-435.

## Owner-account actions (executed by the orchestrator)

- Search Console URL inspection and "Request indexing" of `/automatizaciones/` after the next promotion to `main` - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued in `.claude/state/attended-actions.json`.

## Risks / Trade-offs

- The rendered title is 77 characters with two pipes; Google truncates around 60, after "desde 149 €", so the keyword and price stay visible and "n8n y Make" may be cut. Accepted by the PO (title signal kept, 62 page-owned chars).
- Dropping "para negocios" removes a soft audience cue from the title; the H1 and description keep the business framing.

## UI spec

### Head metadata of `/automatizaciones/` (no visible UI change)

1. **Screens and layout**: no visible screen, layout region, section order or component changes. `<main>` of `/automatizaciones/` (H1, hero, price block, FAQ, CTAs) renders exactly as today. Only the document head changes, through the existing path `src/layouts/ServiceLayout.astro` -> `src/layouts/Layout.astro` -> `src/components/seo/SEO.astro`.
2. **Hierarchy**: n/a on the page. In the search result and the browser tab the keyword phrase comes first and the price second, so truncation (around 60 characters) cuts after the price, never before it.
3. **States**: n/a (static page, no data-driven element changes).
4. **Copy** (text surfaces that change, all fixed by the design, no new copy from UX):
   - Browser tab and search-result title (`<title>`, via `brandedTitle()` in `src/lib/seo-title.ts`): "Automatización de procesos en Sevilla desde 149 € | n8n y Make | Nuria Romero".
   - `og:title` / `twitter:title` (link previews in social and messaging apps): "Automatización de procesos en Sevilla desde 149 € | n8n y Make" (no brand suffix).
   - Meta description and `og:description` (search snippet and link-preview text): as in D2.
   - The visible price block keeps reading "desde 149 €"; it now reads `AUTOMATION_FROM` but its rendered text is identical.
5. **Design system reuse**: no tokens or components touched; the title suffix stays `SITE.name` through `brandedTitle()` (ADR 0016).
6. **Responsive**: n/a (no rendered layout change).
7. **Interactions**: n/a.
8. **Accessibility hand-off**: the document title is what screen readers announce when the page or tab opens; it stays meaningful and unique: it names the service and the city first, then the starting price, then the brand. "€" is announced as "euros" by screen readers, so no text alternative is needed. Nothing else changes for assistive technology.
9. **GEO-ready content**: n/a for visible content (no visible section changes); brand string handled by `brandedTitle()` as above.
