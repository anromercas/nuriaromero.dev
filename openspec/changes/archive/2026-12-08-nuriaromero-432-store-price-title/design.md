## Context

Story [NRD-432](https://nuriaromerodev.atlassian.net/browse/NRD-432), M3 (epic NRD-4), Sprint 33, branch `feat/NRD-432-store-price-title` cut from `develop` (8fbe713). First of the chain NRD-432 -> NRD-435 -> NRD-439 (`Blocks` links): the three stories edit `src/data/services.ts` and the same tests, so this one makes the shared test change once.

Code as it stands:

- `src/data/services.ts:819-826`: `tiendaOnline.seo.title` "Diseño de tienda online en Sevilla | Pasarela de pago propia" (59 chars); `description` "Diseño tiendas online para negocios de Sevilla desde 499 euros, con pasarela de pago propia y sin comisión de marketplace. Presupuesto cerrado." (143 chars, price typed as "499 euros").
- `src/data/store-offer.ts:5`: `export const STORE_FROM = "499 €"`, already the source of `tiendaOnline.pricing.from` (`services.ts:889`), the tiers (`storeTiers`), the FAQ and the page answers.
- Head: `ServiceLayout.astro:37` passes `page.seo.title`/`description` to `Layout`; `SEO.astro` renders `<title>` through `brandedTitle()` (ADR 0016) and `og:title` with the page-owned title (`SEO.astro:32`). The Service `Offer` price is parsed from the tier `from` in `src/lib/schema.ts:136-148`.
- Tests that read the title with a double-quote regex and would break on a template literal: `extractSeoBlocks` in `tests/seo-meta-titles.test.js:12-21` (used for services and niches) and `tests/tienda-online-retarget.test.js:13-18`.
- Guards that stay: `tests/store-offer.test.js:66-83` (the literal "499 €" only in `store-offer.ts`, scan of `.ts`/`.astro` under `src/`) and `:86-90` (`tiendaBlock()` has no "€"); `tests/tienda-online-template.test.js:454-460` (description cites the price, 140-160, "pasarela de pago propia"); `tests/single-price-source.test.js:166-181` (the `/tienda-online-sevilla/` line of `public/llms.txt` includes `desde ${STORE_FROM}`: AC8 is already enforced); `scripts/check-seo-02.mjs:307-314` (one `Offer`, price "499" typed).
- Intent row `src/data/seo-intents.ts:99-107`: `titleSignal` "Diseño de tienda online en Sevilla", `descriptionSignal` "pasarela de pago propia"; owner row `:174`.

## Goals / Non-Goals

**Goals:** price in the title read from `STORE_FROM`; description reads it too; a reusable pattern (tests by module import, `PRICE_TITLES` unit table, `PRICE_TITLE_PAGES` build table) that NRD-435 and NRD-439 extend with one row each.

**Non-Goals:** any price, offer, H1, hero, FAQ copy or keyword change; generating `llms.txt`; the software and automation titles.

## Decisions

### D1 Title interpolated from the price constant

`tiendaOnline.seo.title` becomes the template literal `Diseño de tienda online en Sevilla desde ${STORE_FROM}` ("Diseño de tienda online en Sevilla desde 499 €", 46 chars, 61 with the brand suffix rendered by `brandedTitle()`). "Pasarela de pago propia" leaves the title (it would reach 72 chars) and stays in the description, which keeps the intent row's `descriptionSignal`. "desde" makes clear it is a starting price, as on `/diseno-web-sevilla/`. `og:title` follows automatically because it is the same page-owned title.

### D2 Tests read SEO blocks by module import

`extractSeoBlocks` is removed: `tests/seo-meta-titles.test.js` imports `services.ts` and `niches.ts` (top-level `await import(new URL(...))`, as `tests/software-medida-intent.test.js:5-7`) and reads `seo.title`/`seo.description` from the exported objects; `tests/tienda-online-retarget.test.js` reads `title`, `description`, `h1` and `subtitle` from the imported `tiendaOnline`. Expected values and assertions stay identical, so this is a pure refactor and its own commit (task 1.1). Its tests that check the source text (`${STORE_FROM}` inside the price FAQ) keep reading the file.

### D3 One table-driven unit test and one table-driven build check

`tests/seo-meta-titles.test.js` gets `PRICE_TITLES`, an array of `{ name, page, phrase, from, suffix? }` rows (`{ name: "tiendaOnline", page: tiendaOnline, phrase: "Diseño de tienda online en Sevilla", from: STORE_FROM }`), and one test that, for each row, asserts `seo.title === \`${phrase} desde ${from}${suffix ?? ""}\`` (the optional `suffix` is for NRD-439's "| n8n y Make"), at most 65 chars, no "Nuria Romero"/"nuriaromero.dev", and that `pricing.from === from`. `scripts/check-seo-02.mjs` gets `PRICE_TITLE_PAGES`, an array of `{ route, from }` rows, and checks on `dist/` that `<title>` contains `desde ${from}` and ends with ` | ${SITE.name}`, `og:title` equals the title without the suffix, and every Service `Offer` price equals the number in `from`. The typed `"499"` at `check-seo-02.mjs:312` becomes the number read from `STORE_FROM`. NRD-435 and NRD-439 add one row to each table.

### D4 Meta description with the source price, 140-160

`description` becomes `Diseño tiendas online para negocios de Sevilla desde ${STORE_FROM}, con pasarela de pago propia y sin comisión de marketplace. Presupuesto cerrado por escrito.` (151 chars). With only "499 €" it would drop to 139 chars (below AC7); "por escrito" matches the page's existing promise of a written closed quote (`STORE_FINAL_PRICE_NOTE`) and adds no new claim. The developer may retouch wording within 140-160 keeping "pasarela de pago propia" and no "€" literal in the source block.

### D5 llms.txt stays hand-written, guarded by the existing test

`public/llms.txt:16` already says "desde 499 €" and `tests/single-price-source.test.js` ("the store line follows the store offer source") fails when it differs from `STORE_FROM`, which is exactly AC8. No llms change and no new test for it; the design records the coverage (scenario SCstore-offer-5).

**Files** (layer `app`):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | modify | `tests/seo-meta-titles.test.js` | remove `extractSeoBlocks`; import `services.ts`, `niches.ts` |
| 1.1 | modify | `tests/tienda-online-retarget.test.js` | read fields from imported `tiendaOnline` |
| 1.2 | modify | `src/data/services.ts` | `tiendaOnline.seo.title`, `tiendaOnline.seo.description` |
| 1.2 | modify | `tests/seo-meta-titles.test.js` | `PRICE_TITLES` + test |
| 1.2 | modify | `tests/tienda-online-retarget.test.js` | price FAQ asked once |
| 1.2 | modify | `scripts/check-seo-02.mjs` | `PRICE_TITLE_PAGES`; `Offer` price from `STORE_FROM` |

**Interfaces.**

```js
// tests/seo-meta-titles.test.js
const { services, tiendaOnline, ... } = await import(new URL("../src/data/services.ts", import.meta.url))
const { STORE_FROM } = await import(new URL("../src/data/store-offer.ts", import.meta.url))
const PRICE_TITLES = [
  { name: "tiendaOnline", page: tiendaOnline, phrase: "Diseño de tienda online en Sevilla", from: STORE_FROM },
] // row: { name, page, phrase, from, suffix? }; expected title `${phrase} desde ${from}${suffix ?? ""}`
// scripts/check-seo-02.mjs
const PRICE_TITLE_PAGES = [{ route: "/tienda-online-sevilla/", from: STORE_FROM }]
```

**Data.** No schema, storage or settings change. `src/data/page-freshness.ts` already lists `services.ts` as a source of the page, so `dateModified` moves with the commit (ADR 0017), as intended.

**Test plan (TDD order).**

1. Task 1.1 (refactor, no RED): change both test files to module import; `node --test tests/seo-meta-titles.test.js tests/tienda-online-retarget.test.js` passes before and after, and fails if an expected title is edited by hand.
2. Task 1.2 RED: add the `PRICE_TITLES` test and the description assertions (AC1, AC7; SCstore-offer-1, SCstore-offer-4) and the "price FAQ asked once" test (AC4; SCstore-offer-6); `node --test tests/seo-meta-titles.test.js` fails on the current title.
3. GREEN: edit `tiendaOnline.seo` (D1, D4). Existing guards prove AC3 (SCstore-offer-3: `tests/tienda-online-retarget.test.js` intent and owner tests), AC5 (SCstore-offer-7: `tests/store-offer.test.js` literal scan, `check-seo-02` main texts) and AC8 (SCstore-offer-5: `tests/single-price-source.test.js`).
4. Build check: add `PRICE_TITLE_PAGES` to `scripts/check-seo-02.mjs` (AC1, AC2; SCstore-offer-2, SCstore-offer-5); `pnpm build && node scripts/check-seo-02.mjs`.
5. Full: `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist` (AC6; SCstore-offer-8).

**Real-browser / e2e checks (QA).** Open `/tienda-online-sevilla/` on the dev server: the tab title reads "Diseño de tienda online en Sevilla desde 499 € | Nuria Romero"; view source: `og:title` and `twitter:title` "Diseño de tienda online en Sevilla desde 499 €", meta description as in D4, one `Offer` at 499 EUR. No visible change in `<main>`.

**GEO page quality.** One brand string: the suffix stays `SITE.name` via `brandedTitle()`; the page title holds no brand. No keyword stuffing: one keyword phrase plus the price. Freshness: unchanged mechanism (ADR 0017). No `Organization`, `sameAs` or AI discovery file change.

**ADRs relied on.** 0003 (data in `src/data`), 0004 (SEO head), 0012 (keyword ownership), 0016 (brand suffix, 65-char page-owned limit), 0017 (freshness).

## Owner-account actions (executed by the orchestrator)

- Search Console URL inspection and "Request indexing" of `/tienda-online-sevilla/` after the next promotion to `main` - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued in `.claude/state/attended-actions.json`.

## Risks / Trade-offs

- A test still parsing `services.ts` with a regex would break on the template literal; the search done for this design found only the two files of task 1.1 for the store (NRD-435 and NRD-439 list theirs).
- Dropping "Pasarela de pago propia" from the title loses that differentiator in the SERP line; it stays in the snippet. Accepted by the PO (refinement 2026-12-08).
- The rendered title grows to 61 chars with the suffix; results truncate after the keyword and the price, which come first.

## UI spec

### Head metadata of `/tienda-online-sevilla/` (no visible UI change)

1. **Screens and layout**: no visible screen, layout region, section order or component changes. `<main>` of `/tienda-online-sevilla/` (H1, hero, price block, FAQ, CTAs) renders exactly as today. Only the document head changes, through the existing path `src/layouts/ServiceLayout.astro` -> `src/layouts/Layout.astro` -> `src/components/seo/SEO.astro`.
2. **Hierarchy**: n/a on the page. In the search result and the browser tab the keyword phrase comes first and the price second, so truncation (around 60 characters) cuts after the price, never before it.
3. **States**: n/a (static page, no data-driven element changes).
4. **Copy** (text surfaces that change, all fixed by the design, no new copy from UX):
   - Browser tab and search-result title (`<title>`, via `brandedTitle()` in `src/lib/seo-title.ts`): "Diseño de tienda online en Sevilla desde 499 € | Nuria Romero".
   - `og:title` / `twitter:title` (link previews in social and messaging apps): "Diseño de tienda online en Sevilla desde 499 €" (no brand suffix).
   - Meta description and `og:description` (search snippet and link-preview text): as in D4.
5. **Design system reuse**: no tokens or components touched; the title suffix stays `SITE.name` through `brandedTitle()` (ADR 0016).
6. **Responsive**: n/a (no rendered layout change).
7. **Interactions**: n/a.
8. **Accessibility hand-off**: the document title is what screen readers announce when the page or tab opens; it stays meaningful and unique: it names the service and the city first, then the starting price, then the brand. "€" is announced as "euros" by screen readers, so no text alternative is needed. Nothing else changes for assistive technology.
9. **GEO-ready content**: n/a for visible content (no visible section changes); brand string handled by `brandedTitle()` as above.
