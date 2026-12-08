## Why

Story [NRD-439](https://nuriaromerodev.atlassian.net/browse/NRD-439) (M3, epic NRD-4). Business owners comparing automation prices in Google or an AI assistant get answers built on pages that publish their price (S-2026-12-06-1, `.claude/state/seo/2026-12-06.md`). `/automatizaciones/` publishes "desde 149 €" in its meta description and price block but not in its `<title>` ("Automatización de procesos en Sevilla para negocios | n8n y Make", `src/data/services.ts:293`), and the price is typed twice (`pricing.from: "149 €"` at `:360`, "desde 149 euros" in the description at `:295`).

Blocked by NRD-435 (chain NRD-432 -> NRD-435 -> NRD-439) and built on NRD-432's price-source pattern: one price constant feeds the title, the description and `pricing.from`; tests read SEO blocks by module import; this story adds one row to the `PRICE_TITLES` unit table and the `PRICE_TITLE_PAGES` build check.

## What Changes

- New exported constant `AUTOMATION_FROM = "149 €"` in `src/data/services.ts`, read by `automatizaciones.pricing.from`, `seo.title` and `seo.description`; no "149" typed for this service any more.
- `automatizaciones.seo.title` becomes `Automatización de procesos en Sevilla desde ${AUTOMATION_FROM} | n8n y Make` (62 characters).
- `automatizaciones.seo.description` shows "desde 149 €" from the constant (144 characters).
- Tests that pin the old title or read the block with a double-quote regex are updated (`tests/seo-meta-titles.test.js`, `tests/automatizaciones-intent.test.js`, `tests/automatizaciones-template.test.js`).
- No price, H1 or visible copy changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `automatizaciones-page`: two ADDED requirements (the title shows the published starting price from one constant; the price block, description, title and offer share that constant).

## Impact

- Code: `src/data/services.ts`, `tests/seo-meta-titles.test.js`, `tests/automatizaciones-intent.test.js`, `tests/automatizaciones-template.test.js`, `scripts/check-seo-02.mjs`. Layer `app` only.
- No dependency, schema, URL or structured-data shape change; `public/llms.txt` lists no automation price and does not change.
- Not radical: the published price does not change (PRD section 9).

## Out of scope

Adding a rank-tracking keyword for `/automatizaciones/` (open owner question in the SEO report) and the agentes.ai directory listing (NRD-324).

## Acceptance criteria

AC1: Dado que /automatizaciones/ aparece en un resultado de búsqueda, cuando leo su título, entonces muestra el precio de partida publicado «desde 149 €», las palabras «automatización de procesos» y «Sevilla» y la marca, y la parte propia del título tiene 65 caracteres como máximo.
AC2: Dado que el precio de partida de automatización cambia en la fuente única de datos del sitio, cuando se construye la página, entonces el título, el bloque de precio y la meta description muestran el mismo precio nuevo sin editarlos a mano.
AC3: Dado que leo el título y el bloque de precio, cuando busco qué significa la cifra, entonces queda claro que es un precio «desde» (punto de partida).
AC4: Dado que el cambio está terminado, cuando comparo la página con la de antes, entonces ningún precio cambia, el H1 no cambia y ningún texto promete posiciones ni resultados.
AC5: Dado que el cambio está terminado, cuando se ejecutan las pruebas y las comprobaciones automáticas del sitio, entonces todas pasan, incluida una prueba nueva que fallaba antes del cambio.
