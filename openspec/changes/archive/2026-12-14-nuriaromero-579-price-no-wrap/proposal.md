## Why

Story [NRD-579](https://nuriaromerodev.atlassian.net/browse/NRD-579). Prices are written with an ordinary space between the figure and `€` (`src/data/store-offer.ts:5`, `src/data/services.ts:12-22`, `:593-614`, `src/data/niches.ts:60`), so on a narrow window or with enlarged text the browser can leave `€` alone on the next line (seen by NRD-514 QA in the plan note of `/diseno-web-sevilla/` at 375 px, `src/data/services.ts:134`). Only one field keeps them together today (`src/components/seo-local/SectionHeading.astro:28`).

## What Changes

- New pure functions in `src/lib/price-text.ts`: `keepPricesTogether(text)` turns "figure, ordinary white space, `€`" into "figure, U+00A0, `€`"; `keepBodyPricesTogether(html)` applies it to the text nodes after `<body` only; `keepsPricesOn(pathname)` excludes blog post pages.
- New Astro middleware `src/middleware.ts` runs `keepBodyPricesTogether` on every HTML page at render time (build and dev), except `/blog/<slug>/` pages (NRD-592).
- The plan card price (`SeoLocalPlans.astro`, styles only) scales with its card so a joined price such as `300 €/mes` fits at 320 px with 200 % text instead of overflowing the card.
- `SectionHeading.astro` reuses `keepPricesTogether` instead of its own regex.
- Text extractors of checks and tests that compare visible price text treat U+00A0 as a space, if any of them does not already.
- ADR 0023 records the build-time body text pass.
- New capability `price-display`.

## Capabilities

### New Capabilities

- `price-display`: every price shown in the body of a public page keeps its figure and `€` on one line, without changing the price text of the head, structured data or `llms.txt`.

### Modified Capabilities

None.

## Impact

`src/lib/price-text.ts`, `src/middleware.ts`, `src/components/seo-local/SectionHeading.astro`, possibly text extractors under `scripts/` and `tests/` (layer `app`), `docs/adr/0023-build-time-body-text-pass.md`. Visible text of the built pages gains U+00A0 inside prices; no figure, offer or copy changes (not the radical "price change"). No dependency; output stays static (Astro runs middleware at build time for prerendered pages).

## Out of scope

- Blog post content (NRD-592).
- Any change to a figure, an offer or the data strings.
- Keeping `+ IVA` on the line of the price.

## Acceptance criteria

- AC1: Dado cualquier precio que muestra una página pública del sitio fuera de las entradas del blog, cuando la veo a 320 px de ancho con el texto al 200 %, entonces la cifra y «€» quedan en la misma línea, y también «/mes» cuando va pegado al «€».
- AC2: Dado que se añade un precio nuevo en los datos del sitio, cuando se construye la página que lo muestra, entonces tampoco se parte entre la cifra y «€» sin que nadie lo tenga que marcar a mano.
- AC3: Dado que reviso el título de la página, la meta description, las etiquetas para compartir en redes sociales, los datos estructurados y llms.txt, cuando comparo sus precios con los de antes del cambio, entonces el texto de cada precio es el mismo.
- AC4: Dado un rango de precios o un precio mensual seguido de «+ IVA», cuando lo veo a 320 px de ancho con el texto al 200 %, entonces cada cifra queda en la misma línea que su «€».
