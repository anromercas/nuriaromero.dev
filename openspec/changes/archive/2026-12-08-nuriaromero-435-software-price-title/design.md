## Context

Story [NRD-435](https://nuriaromerodev.atlassian.net/browse/NRD-435), M3 (epic NRD-4), Sprint 33, branch `feat/NRD-435-software-price-title` cut from `develop` (8fbe713). Second of the chain NRD-432 -> NRD-435 -> NRD-439. **Blocked by NRD-432**: this design builds on the price-source pattern of `openspec/changes/nuriaromero-432-store-price-title/design.md` (D1 title interpolated from the price constant; D2 tests read SEO blocks by module import; D3 the `PRICE_TITLES` unit table in `tests/seo-meta-titles.test.js` and the `PRICE_TITLE_PAGES` build table in `scripts/check-seo-02.mjs`). Development starts after NRD-432 is merged into `develop` and the branch is rebased on it; if NRD-432's final names differ, use them.

Code as it stands:

- `src/data/services.ts:15-16`: `const SOFTWARE_FROM = "999 €"` (not exported), already the source of `pricing.from` (`:251`), the hero subtitle "Primera fase desde ${SOFTWARE_FROM}, con precio cerrado." (`:197`) and the price FAQ (`:272`).
- `:188-192`: `seo.title` "Desarrollo de software a medida en Sevilla | Aplicaciones web"; `seo.description` "Desarrollo de software y aplicaciones web a medida en Sevilla, desde 999 euros: gestión, reservas y portales de cliente. +10 años de experiencia." (145 chars, price typed).
- Tests pinning the old title word for word: `tests/seo-meta-titles.test.js:64-90` (the four service titles "no cambian"), `tests/software-medida-intent.test.js:26-33`, `tests/software-template.test.js:239-242`. Guard that stays: `tests/software-template.test.js:195-201` (the literal `"999 €"` once in `services.ts`, `const SOFTWARE_FROM = "999 €"` present, `pricing.from` reads it).
- Living spec `software-page`: "Desarrollo de software a medida en Sevilla" in title and H1, "aplicaciones web a medida" in the description (unchanged by this story).
- The Service `Offer` price comes from `pricing.from` through `src/lib/schema.ts:156-162`; `og:title` is the page-owned title (`SEO.astro:32`).

## Goals / Non-Goals

**Goals:** price in the software title and description read from `SOFTWARE_FROM`; the old word-for-word title pins replaced by checks against the constant; one row added to each of NRD-432's tables.

**Non-Goals:** price, offer, H1, hero copy, keyword owner, `public/llms.txt` (it lists no software price).

## Decisions

### D1 Export SOFTWARE_FROM and interpolate it in title and description

`SOFTWARE_FROM` becomes `export const` (the guard regex `/const SOFTWARE_FROM = "999 €"/` still matches). Title: `Desarrollo de software a medida en Sevilla desde ${SOFTWARE_FROM}` (54 chars, 69 rendered with the suffix). Description: `Desarrollo de software y aplicaciones web a medida en Sevilla, desde ${SOFTWARE_FROM}: gestión, reservas y portales de cliente. +10 años de experiencia.` (141 chars). "Aplicaciones web" leaves the title (73 chars otherwise) and stays in the description, which keeps the spec's "aplicaciones web a medida" (AC6).

### D2 Reuse NRD-432's tables, one row each

Add `{ name: "desarrolloSoftware", page: desarrolloSoftware, phrase: "Desarrollo de software a medida en Sevilla", from: SOFTWARE_FROM }` to `PRICE_TITLES` and `{ route: "/desarrollo-software-medida/", from: SOFTWARE_FROM }` to `PRICE_TITLE_PAGES`. Remove `desarrolloSoftware` from the frozen-title list in `tests/seo-meta-titles.test.js` (that test keeps `disenoWeb`, `automatizaciones` and `inteligenciaArtificial`; NRD-439 removes `automatizaciones`). `tests/software-medida-intent.test.js` and `tests/software-template.test.js` expect `` `Desarrollo de software a medida en Sevilla desde ${SOFTWARE_FROM}` `` instead of the old string.

### D3 "What the price covers" is pinned on the hero, not added to the title

The title says "desde", and the hero subtitle already states "Primera fase desde 999 €, con precio cerrado." (AC2). A test pins that the subtitle contains `Primera fase desde ${SOFTWARE_FROM}` and "precio cerrado"; no copy changes, which keeps the title within 65 characters.

**Files** (layer `app`):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | modify | `src/data/services.ts` | `export const SOFTWARE_FROM`, `desarrolloSoftware.seo.title`, `.description` |
| 1.1 | modify | `tests/seo-meta-titles.test.js` | `PRICE_TITLES` row; frozen list without `desarrolloSoftware` |
| 1.1 | modify | `tests/software-medida-intent.test.js` | expected title from `SOFTWARE_FROM` |
| 1.1 | modify | `tests/software-template.test.js` | expected title; subtitle "what the price covers" test |
| 1.1 | modify | `scripts/check-seo-02.mjs` | `PRICE_TITLE_PAGES` row |

**Interfaces.**

```ts
// src/data/services.ts
export const SOFTWARE_FROM = "999 €"
```

**Data.** No schema, storage or settings change. The page's freshness sources already include `services.ts` (ADR 0017).

**Test plan (TDD order).**

1. RED: add the `PRICE_TITLES` row (AC1, AC6; SCsoftware-page-1) and change the expected title and description in `tests/software-medida-intent.test.js` (SCsoftware-page-4); `node --test tests/seo-meta-titles.test.js tests/software-medida-intent.test.js` fails on the current title. Add the subtitle test in `tests/software-template.test.js` (AC2; SCsoftware-page-3; passes already and guards the copy).
2. GREEN: D1 in `services.ts`; update the expected title in `tests/software-template.test.js:241`. The `"999 €"`-once guard proves no second typed price (SCsoftware-page-4, SCsoftware-page-5).
3. Build check: `PRICE_TITLE_PAGES` row (AC1, AC3; SCsoftware-page-2, SCsoftware-page-5); `pnpm build && node scripts/check-seo-02.mjs`.
4. Full: `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist` (AC4, AC5; SCsoftware-page-6 through the existing H1, keyword-ownership and no-promise tests; SCsoftware-page-7).

**Real-browser / e2e checks (QA).** On the dev server, `/desarrollo-software-medida/`: tab title "Desarrollo de software a medida en Sevilla desde 999 € | Nuria Romero"; view source: `og:title` without suffix, meta description per D1, one `Offer` at 999 EUR; `<main>` unchanged.

**GEO page quality.** Brand only through the suffix (ADR 0016); no keyword stuffing; freshness mechanism unchanged; no `Organization`, `sameAs` or AI discovery change.

**ADRs relied on.** 0003, 0004, 0012, 0016, 0017; pattern of NRD-432 (`nuriaromero-432-store-price-title`).

## Owner-account actions (executed by the orchestrator)

- Search Console URL inspection and "Request indexing" of `/desarrollo-software-medida/` after the next promotion to `main` - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued in `.claude/state/attended-actions.json`.

## Risks / Trade-offs

- Merge order: if this branch is cut before NRD-432 lands, `tests/seo-meta-titles.test.js` and `scripts/check-seo-02.mjs` conflict; the `Blocks` link and WIP 1 prevent it.
- The rendered title is 69 characters; Google may truncate after "999 €", the keyword and price come first.

## UI spec

### Head metadata of `/desarrollo-software-medida/` (no visible UI change)

1. **Screens and layout**: no visible screen, layout region, section order or component changes. `<main>` of `/desarrollo-software-medida/` (H1, hero, price block, FAQ, CTAs) renders exactly as today. Only the document head changes, through the existing path `src/layouts/ServiceLayout.astro` -> `src/layouts/Layout.astro` -> `src/components/seo/SEO.astro`.
2. **Hierarchy**: n/a on the page. In the search result and the browser tab the keyword phrase comes first and the price second, so truncation (around 60 characters) cuts after the price, never before it.
3. **States**: n/a (static page, no data-driven element changes).
4. **Copy** (text surfaces that change, all fixed by the design, no new copy from UX):
   - Browser tab and search-result title (`<title>`, via `brandedTitle()` in `src/lib/seo-title.ts`): "Desarrollo de software a medida en Sevilla desde 999 € | Nuria Romero".
   - `og:title` / `twitter:title` (link previews in social and messaging apps): "Desarrollo de software a medida en Sevilla desde 999 €" (no brand suffix).
   - Meta description and `og:description` (search snippet and link-preview text): as in D1.
   - The hero subtitle "Primera fase desde 999 €, con precio cerrado." stays as is (D3): it is visible today and only gets a test.
5. **Design system reuse**: no tokens or components touched; the title suffix stays `SITE.name` through `brandedTitle()` (ADR 0016).
6. **Responsive**: n/a (no rendered layout change).
7. **Interactions**: n/a.
8. **Accessibility hand-off**: the document title is what screen readers announce when the page or tab opens; it stays meaningful and unique: it names the service and the city first, then the starting price, then the brand. "€" is announced as "euros" by screen readers, so no text alternative is needed. Nothing else changes for assistive technology.
9. **GEO-ready content**: n/a for visible content (no visible section changes); brand string handled by `brandedTitle()` as above.
