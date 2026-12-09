## Context

Story [NRD-453](https://nuriaromerodev.atlassian.net/browse/NRD-453), M3 (epic NRD-4), Sprint 33, branch `feat/NRD-453-ia-price-title` cut from `develop` (864b86d). **Blocked by NRD-433** (both edit `src/data/services.ts`; WIP 1, in series): development starts after NRD-433 is merged into `develop` and this branch is updated from it. NRD-439 (its earlier blocker) is done. Built on the price-source pattern of NRD-432/435/439 (archived changes `2026-12-08-nuriaromero-432-store-price-title`, `-435-software-price-title`, `-439-automation-price-title`).

Code as it stands:

- `src/data/services.ts:19`: `const AI_FROM = "399 €"` (not exported); `:413` title "Inteligencia artificial para empresas en Sevilla | Chatbots" (59 chars); `:414-415` description (no price); `:476` `pricing.from: AI_FROM`; `:513` cost answer "cuesta desde ${AI_FROM}". `WEB_FROM` (`:13`) is also "399 €".
- Tests pinning the current state: `tests/ia-intent.test.js:24-32` (title literal), `tests/ia-template.test.js:206` (`^const AI_FROM = "399 €"$`), `:267` (title literal), `tests/seo-meta-titles.test.js:95-114` (`expectedTitles.inteligenciaArtificial`), `:21-41` `PRICE_TITLES`.
- `scripts/check-seo-02.mjs:12-16` `PRICE_TITLE_PAGES`, `:351-378` checks `<title>` contains "desde <from>", ends with the brand suffix, `og:title` equals the title without brand, and every Service `Offer` price equals the number.
- Intent row `src/data/seo-intents.ts:181-193`: `titleSignal` "Inteligencia artificial para empresas en Sevilla", `descriptionSignal` "chatbots que atienden clientes". Living spec `ai-page` keeps intent placement (title at most 65) and "Price and timing come from the published data"; neither pins "| Chatbots", so this change only ADDS requirements.

## Goals / Non-Goals

**Goals:** the title reads the price from `AI_FROM`; one row in each of NRD-432's tables; the title source is proven to interpolate the constant.

**Non-Goals:** price, H1, meta description, hero, plan, `public/llms.txt`, rank-tracking config.

## Decisions

### D1 Export AI_FROM, value unchanged

`const AI_FROM` becomes `export const AI_FROM = "399 €"` with its existing comment, like `SOFTWARE_FROM` and `AUTOMATION_FROM`, so tests and `check-seo-02.mjs` import it instead of retyping "399 €". It stays separate from `WEB_FROM`: equal today, different products.

### D2 Title interpolates the constant, suffix dropped

Title: `Inteligencia artificial para empresas en Sevilla desde ${AI_FROM}` (60 chars). " | Chatbots" leaves the title because the phrase plus price plus that suffix would be 70 chars (over 65); "chatbots" remains in the unchanged description (`descriptionSignal`). "desde" before the price covers AC3. The description is not touched (AC4, out of scope).

### D3 Tests by module import, plus a source check

`PRICE_TITLES` gets `{ name: "inteligenciaArtificial", page: services.inteligenciaArtificial, phrase: "Inteligencia artificial para empresas en Sevilla", from: AI_FROM }` and `inteligenciaArtificial` leaves `expectedTitles`. Because `AI_FROM` and `WEB_FROM` share a value, `tests/ia-intent.test.js` also reads the source and asserts the `inteligenciaArtificial` title is a template literal containing `desde ${AI_FROM}` (pattern of `tests/ia-template.test.js:405-406`). `tests/ia-template.test.js:206` matches `^export const AI_FROM = "399 €"$`; `:267` asserts the new title and the unchanged description. `PRICE_TITLE_PAGES` gets `{ route: "/inteligencia-artificial/", from: AI_FROM }`.

**Files** (layer `app`):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | modify | `src/data/services.ts` | `export const AI_FROM`; `inteligenciaArtificial.seo.title` |
| 1.1 | modify | `tests/seo-meta-titles.test.js` | import `AI_FROM`; `PRICE_TITLES` row; `expectedTitles` without `inteligenciaArtificial` |
| 1.1 | modify | `tests/ia-intent.test.js` | title test (value, length, source interpolation) |
| 1.1 | modify | `tests/ia-template.test.js` | `:206` export regex; `:267` title |
| 1.1 | modify | `scripts/check-seo-02.mjs` | import `AI_FROM`; `PRICE_TITLE_PAGES` row |

**Interfaces.**

```ts
// src/data/services.ts
export const AI_FROM = "399 €"
```

**Data.** No schema, storage or settings change; the page freshness sources already include `services.ts` (ADR 0017).

**Test plan (TDD order).**

1. RED: `PRICE_TITLES` row in `tests/seo-meta-titles.test.js` (AC1, AC3; SCai-page-1) and the source-interpolation assertion in `tests/ia-intent.test.js` (AC2; SCai-page-3); `node --test tests/seo-meta-titles.test.js tests/ia-intent.test.js` fails on the current code.
2. GREEN: D1 and D2 in `services.ts`; update `tests/ia-template.test.js:206` and `:267` (AC4: description and H1 asserted unchanged; SCai-page-5).
3. Build check: `PRICE_TITLE_PAGES` row (AC1, AC2; SCai-page-2, SCai-page-4); `pnpm build && node scripts/check-seo-02.mjs`.
4. Full: `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist` (AC5; SCai-page-6).

**Real-browser / e2e checks (QA).** On the dev server, `/inteligencia-artificial/`: tab title "Inteligencia artificial para empresas en Sevilla desde 399 € | Nuria Romero"; view source: `og:title` without the brand suffix, meta description unchanged, one `Offer` at 399 EUR; price block still "desde 399 €"; `<main>` unchanged.

**GEO page quality.** Brand only through the suffix (ADR 0016); no keyword stuffing; freshness unchanged; no `Organization`, `sameAs` or AI discovery change (`/ai/summary.json` reads the description, which does not change).

**ADRs relied on.** 0003, 0004, 0012, 0016, 0017; pattern of NRD-432, NRD-435 and NRD-439.

## Owner-account actions (executed by the orchestrator)

- Search Console URL inspection and "Request indexing" of `/inteligencia-artificial/` after the next promotion to `main` - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued in `.claude/state/attended-actions.json`.

## Risks / Trade-offs

- The rendered title is 75 characters; Google truncates around 60, right after "desde 399 €", so phrase and price stay visible and the brand may be cut. Same trade-off accepted for NRD-439.
- "Chatbots" leaves the title; the description keeps "chatbots que atienden clientes" and the H2s keep the service framing.

## UI spec

No visible UI change. The story only changes document metadata of `/inteligencia-artificial/` (`<title>` and `og:title`, passed from `inteligenciaArtificial.seo.title` in `src/data/services.ts` through `src/layouts/ServiceLayout.astro` to `src/layouts/Layout.astro`). Nothing inside `<body>` changes: hero, H1, price block ("desde 399 €"), sections, CTAs, navigation, tokens and components stay as they are; `src/pages/inteligencia-artificial.astro` is not touched.

### Page head of /inteligencia-artificial/

1. **Screens and layout**: none; no view or component is added, moved or restyled.
2. **Hierarchy**: the affected surfaces are the browser tab, bookmarks, history, share cards and the search result. Reading order: phrase, then price, then the existing brand suffix added by the layout.
3. **States**: n/a (static metadata, no data-driven element).
4. **Copy**: exact strings, fixed by D2 and the published price constant `AI_FROM`:
   - `<title>`: `Inteligencia artificial para empresas en Sevilla desde 399 € | Nuria Romero`
   - `og:title`: `Inteligencia artificial para empresas en Sevilla desde 399 €`
   - Price written with a space before the euro sign ("399 €"), as in the on-page price block and the other price titles (NRD-432/435/439). Meta description unchanged.
5. **Design system reuse**: n/a for visuals; the title follows the existing price-title pattern (phrase + "desde <price>" + brand suffix) of the store, custom software and automation pages.
6. **Responsive**: n/a on the page. Narrow tabs and the SERP truncate from the end, so the brand suffix is cut first and "desde 399 €" stays within the first ~60 characters (see Risks).
7. **Interactions**: none.
8. **Accessibility hand-off**: the document title is the page name screen readers announce on load; it stays unique on the site and starts with the page topic. No focus, landmark or announcement change.
9. **GEO-ready content**: on-page content unchanged; the brand appears only through the layout suffix, as the canonical brand string; no added keywords, hidden text or date change.
