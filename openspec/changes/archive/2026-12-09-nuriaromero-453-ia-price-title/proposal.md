## Why

Story [NRD-453](https://nuriaromerodev.atlassian.net/browse/NRD-453) (M3, epic NRD-4). After NRD-432, NRD-435 and NRD-439 every in-focus service page with its own price shows its "desde" price in the `<title>` except `/inteligencia-artificial/`, whose title is "Inteligencia artificial para empresas en Sevilla | Chatbots" (`src/data/services.ts:413`), although the page publishes "desde 399 €" in its price block and FAQ from `AI_FROM` (`src/data/services.ts:19`, read at `:476` and `:513`). AI assistants and SERPs build price answers on pages that publish their price (SEO reports of 2026-12-01 to 2026-12-08).

Blocked by NRD-433 (both edit `src/data/services.ts`; NRD-433 runs first) and built on NRD-432's price-source pattern: the price constant feeds the title, tests read the SEO block by module import, one row in the `PRICE_TITLES` unit table and one in the `PRICE_TITLE_PAGES` build check.

## What Changes

- `AI_FROM` is exported from `src/data/services.ts` (value unchanged, "399 €").
- `inteligenciaArtificial.seo.title` becomes `Inteligencia artificial para empresas en Sevilla desde ${AI_FROM}` (60 characters); " | Chatbots" leaves the title, "chatbots" stays in the unchanged meta description.
- Tests that pin the old title or the non-exported constant are updated (`tests/seo-meta-titles.test.js`, `tests/ia-intent.test.js`, `tests/ia-template.test.js`), and `scripts/check-seo-02.mjs` checks the built title.
- No price, H1, meta description or visible copy changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ai-page`: two ADDED requirements (the title shows the published starting price read from `AI_FROM`; the title and the price block share that constant).

## Impact

- Code: `src/data/services.ts`, `tests/seo-meta-titles.test.js`, `tests/ia-intent.test.js`, `tests/ia-template.test.js`, `scripts/check-seo-02.mjs`. Layer `app` only.
- No dependency, schema, URL or structured-data shape change. Not radical: the published price does not change (PRD section 9).

## Out of scope

- The price in the meta description of `/inteligencia-artificial/` (PO decision, refinement of 2026-12-09).
- `public/llms.txt:15`, which types "Desde 399 €" by hand (site-wide issue, outside this story).

## Acceptance criteria

AC1: Dado que /inteligencia-artificial/ aparece en un resultado de búsqueda, cuando leo su título, entonces conserva «Inteligencia artificial para empresas en Sevilla» (la señal de `src/data/seo-intents.ts:139`), muestra el precio de partida publicado «desde 399 €» y la marca, y la parte propia del título tiene 65 caracteres como máximo (regla de ADR 0016).
AC2: Dado que el precio de partida publicado de IA cambia en la fuente única de precios, cuando se construye la página, entonces el título y el bloque de precio muestran el mismo precio nuevo sin editarlos a mano (ningún «399» escrito a mano en el título: el título se compone a partir de la fuente única).
AC3: Dado que leo el título, cuando busco qué significa la cifra, entonces queda claro que es un precio «desde».
AC4: Dado que el cambio está terminado, cuando comparo la página con la de antes, entonces ningún precio cambia, el H1 y la meta description no cambian y ningún texto promete posiciones, resultados ni recomendaciones de IA.
AC5: Dado que el cambio está terminado, cuando se ejecutan `node --test tests/*.test.js`, `pnpm build` y `pnpm check:seo:dist`, entonces todo pasa, incluida una prueba nueva que fallaba antes del cambio.
