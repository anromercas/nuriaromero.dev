## Why

Story [NRD-435](https://nuriaromerodev.atlassian.net/browse/NRD-435) (M3, epic NRD-4). Companies in Seville asking Google or ChatGPT who builds a web application and what it costs get sources ordered by published price (S-2026-12-03-1, `.claude/state/seo/2026-12-03.md`: ChatGPT cites a competitor for a title with price and does not cite the site). `/desarrollo-software-medida/` publishes "desde 999 €" in its description, body, FAQ and `Offer`, but its `<title>` ("Desarrollo de software a medida en Sevilla | Aplicaciones web", `src/data/services.ts:189`) has no price, and the description types the price by hand ("999 euros", `:191`).

Blocked by NRD-432 and built on its price-source pattern: the title is interpolated from the price constant, tests read SEO blocks by module import, and this story adds one row to the `PRICE_TITLES` unit table and to the `PRICE_TITLE_PAGES` build check that NRD-432 creates. It blocks NRD-439.

## What Changes

- `SOFTWARE_FROM` (`src/data/services.ts:16`) is exported so tests can read it.
- `desarrolloSoftware.seo.title` becomes `Desarrollo de software a medida en Sevilla desde ${SOFTWARE_FROM}` (54 characters); "Aplicaciones web" leaves the title and stays in the meta description.
- `desarrolloSoftware.seo.description` interpolates `SOFTWARE_FROM` ("999 €" instead of "999 euros", 141 characters).
- Tests that pin the old title word for word are updated to require the price from `SOFTWARE_FROM` (`tests/seo-meta-titles.test.js`, `tests/software-medida-intent.test.js`, `tests/software-template.test.js`).
- No price, offer, H1, keyword owner or visible copy changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `software-page`: two ADDED requirements (the title shows the published starting price from the single source; head and offer follow that source).

## Impact

- Code: `src/data/services.ts` (`SOFTWARE_FROM` export, `desarrolloSoftware.seo`), `tests/seo-meta-titles.test.js`, `tests/software-medida-intent.test.js`, `tests/software-template.test.js`, `scripts/check-seo-02.mjs`. Layer `app` only.
- No dependency, schema, URL or structured-data shape change; `public/llms.txt` lists no software price and does not change.
- Not radical: the published price does not change (PRD section 9).

## Out of scope

Changing the price or the offer (radical, PRD section 9), the H1 or the page's owned keyword; the automation title (NRD-439).

## Acceptance criteria

AC1: Dado que /desarrollo-software-medida/ aparece en un resultado de búsqueda, cuando leo su título, entonces muestra el precio de partida publicado «desde 999 €», las palabras «software a medida» y «Sevilla» y la marca, y la parte propia del título tiene 65 caracteres como máximo.
AC2: Dado que leo el título y la página, cuando busco qué cubre ese precio, entonces el texto deja claro que es el precio de una primera fase o herramienta sencilla con precio cerrado, como ya dice la cabecera de la página.
AC3: Dado que el precio de partida de software cambia en la fuente única de datos del sitio, cuando se construye la página, entonces el título, la meta description, el título para redes sociales y la oferta de los datos estructurados muestran el mismo precio nuevo sin editarlos a mano.
AC4: Dado que el cambio está terminado, cuando comparo la página con la de antes, entonces ningún precio cambia, el H1 y el término que trabaja la página no cambian y ningún texto promete posiciones ni resultados.
AC5: Dado que el cambio está terminado, cuando se ejecutan las pruebas y las comprobaciones automáticas del sitio, entonces todas pasan, incluida una prueba nueva que fallaba antes del cambio.
AC6: Dado que el título lleva el precio, cuando leo el título y la meta description, entonces «Aplicaciones web» ya no está en el título y la meta description sigue mencionando las aplicaciones web.
