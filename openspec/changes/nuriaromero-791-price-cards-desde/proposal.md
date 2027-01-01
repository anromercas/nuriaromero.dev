# Proposal

## Why

[NRD-791](https://nuriaromerodev.atlassian.net/browse/NRD-791). The titles and texts of the service pages say «desde 149 €», but the plan card shows «149 €» alone, so a visitor can take a minimum for the final price.

## What Changes

- The plan cards of the service pages say «Desde» before a one-time price, which is always a minimum: landing, web of up to 5 pages, online store, chatbot, automation and software.
- The monthly plans look the same as before.
- The SEO checks fail, and name the page, when a one-time price card lacks «Desde».

No radical change: no price changes, and no new dependency, service or data field.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `price-display`: two added requirements, one for the text of the plan card price and one for its build check.
- `automatizaciones-page`: the word limit with the Google rating and the post link goes from 890 to 891, for the word «Desde».

## Impact

`src/components/seo-local/SeoLocalPlans.astro`, a new `src/lib/plan-price.ts`, `scripts/check-seo-02.mjs` with a new contract file, `DESIGN.md` and tests. Pages that show it: `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/desarrollo-software-medida/`, `/automatizaciones/` and `/inteligencia-artificial/`.

## Out of scope

- «+ IVA» (NRD-793), the niche pages and their `PricingCard`, titles, descriptions, headings and structured data.
- `src/data/services.ts`, and every file changed by the open PRs 373, 368, 377 and 388.

## Acceptance criteria

AC1: Dado que el precio de un servicio está en la lista de mínimos, cuando miro su tarjeta en la página del servicio, entonces leo «Desde» delante de la cifra, por ejemplo «Desde 149 €».

AC2: Dado que el precio es fijo, como los planes mensuales de /seo-local-sevilla/ y /seo-para-ia/, cuando miro su tarjeta, entonces se ve igual que antes.

AC3: Dado que abro la página a 320 px, con el texto al 100 % y al 200 %, cuando miro la tarjeta con su texto actual y con el más largo previsto, «Desde 499 € + IVA», entonces se lee entero en una o dos líneas, la cifra y «€» van juntas y no aparece desplazamiento horizontal.

AC4: Dado que una página publica un precio de pago único como mínimo y su tarjeta da la cifra sin «Desde», cuando se ejecutan las comprobaciones del proyecto, entonces fallan y nombran la página; los planes mensuales no cuentan.

AC5: Dado que NRD-796 compara la semana del 2027-01-07 al 2027-01-13, cuando este cambio se integra antes del 2027-01-14, entonces la fecha de actualización de /seo-local-sevilla/ no cambia.
