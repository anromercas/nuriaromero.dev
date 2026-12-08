## Why

Story [NRD-432](https://nuriaromerodev.atlassian.net/browse/NRD-432) (M3, epic NRD-4). Answer engines and Google build price comparisons from page titles: `/tienda-online-sevilla/` publishes "desde 499 €" in its meta description, body, FAQ and JSON-LD, but its `<title>` ("Diseño de tienda online en Sevilla | Pasarela de pago propia", `src/data/services.ts:823`) carries no price, unlike `/diseno-web-sevilla/` and `/seo-local-sevilla/`. Evidence: S-2026-12-01-1 (`.claude/state/seo/2026-12-01.md`), ChatGPT answers ordered by published price that do not cite the site.

This story is the first of the price-in-title chain NRD-432 -> NRD-435 -> NRD-439: it sets the pattern (title interpolated from the price constant, tests that read SEO blocks by module import, one table-driven unit test and one table-driven build check) that the two later stories extend with one row each.

## What Changes

- `tiendaOnline.seo.title` becomes `Diseño de tienda online en Sevilla desde ${STORE_FROM}` (46 characters); "Pasarela de pago propia" leaves the title and stays in the meta description.
- `tiendaOnline.seo.description` interpolates `STORE_FROM` ("499 €" instead of "499 euros") and is retouched to stay within 140-160 characters.
- Tests stop extracting `seo.title` / `seo.description` from `services.ts` and `niches.ts` with a double-quote regex and import the modules instead (`tests/seo-meta-titles.test.js`, `tests/tienda-online-retarget.test.js`).
- New table-driven unit test (`PRICE_TITLES` in `tests/seo-meta-titles.test.js`) and a table-driven build check (`PRICE_TITLE_PAGES` in `scripts/check-seo-02.mjs`) that compare the title, `og:title` and the Service `Offer` with the price constant.
- No price, offer, H1, keyword owner or visible copy changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `store-offer`: two ADDED requirements (the store title shows the starting price from the store offer source; the store head and offer follow that source).

## Impact

- Code: `src/data/services.ts` (`tiendaOnline.seo`), `scripts/check-seo-02.mjs`, `tests/seo-meta-titles.test.js`, `tests/tienda-online-retarget.test.js`. Layer `app` only.
- No dependency, schema, storage, URL or structured-data shape change. `public/llms.txt` stays hand-written; the existing test in `tests/single-price-source.test.js` already compares its store line with `STORE_FROM`.
- Not radical: the published price does not change (PRD section 9).

## Out of scope

- Re-reading the SERP and measuring after indexing (NRD-125).
- Generating `public/llms.txt` from data.
- The titles of `/desarrollo-software-medida/` (NRD-435) and `/automatizaciones/` (NRD-439).

## Acceptance criteria

AC1: Dado que /tienda-online-sevilla/ aparece en un resultado de búsqueda, cuando leo su título, entonces empieza por «Diseño de tienda online en Sevilla», muestra el precio de partida publicado «desde 499 €» y la marca, y la parte propia del título tiene 65 caracteres como máximo.
AC2: Dado que el precio de partida de la tienda cambia en la fuente única de datos del sitio, cuando se construye la página, entonces el título, la meta description, el título para redes sociales y la oferta de los datos estructurados muestran el mismo precio nuevo sin editarlos a mano.
AC3: Dado que se cambia el título, cuando se revisa qué término trabaja la página, entonces sigue asignada a «diseño tienda online sevilla» y su texto no se reorienta hacia «tienda online sevilla».
AC4: Dado que se cambia el título, cuando leo la FAQ de la página, entonces la pregunta «¿Cuánto cuesta una tienda online en Sevilla?» aparece una sola vez y sigue diciendo qué incluye el precio (panel, pago con tarjeta, formación).
AC5: Dado que el cambio está terminado, cuando comparo los precios de la página con los de antes, entonces ningún precio cambia y ningún texto promete posiciones.
AC6: Dado que el cambio está terminado, cuando se ejecutan las pruebas y las comprobaciones automáticas del sitio, entonces todas pasan, incluida una prueba nueva que fallaba antes del cambio.
AC7: Dado que el precio se muestra como «499 €», cuando leo la meta description, entonces tiene entre 140 y 160 caracteres y sigue mencionando la pasarela de pago propia.
AC8: Dado que el precio de partida de la tienda cambia en la fuente única de datos del sitio, cuando se ejecutan las pruebas, entonces fallan si el resumen del sitio para asistentes de IA (llms.txt) no muestra ese mismo precio.
