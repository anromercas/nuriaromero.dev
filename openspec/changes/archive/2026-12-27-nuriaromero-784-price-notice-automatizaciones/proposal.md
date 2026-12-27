# Proposal

## Why

NRD-784: https://nuriaromerodev.atlassian.net/browse/NRD-784

The "desde 149 €" price of `/automatizaciones/` does not include what WhatsApp and the tools charge, and the client pays for it. The page does not say so. The owner decided on 2026-12-27 to say it next to the price and approved the text.

## What Changes

- The price card shows the approved text right after the current note, in the same paragraph and before the booking button.
- Two other sentences of the page get three words shorter each, so it stays within 890 words with the Google rating and the NRD-456 link.
- Tests fail if the notice disappears, changes or leaves the price card, and if the page goes over 890 words.
- The living spec says 700 to 900 words, as the check already does, instead of 700 to 800.

No radical change: no price changes, no new dependency, no URL change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `automatizaciones-page`: the price card says which costs are not included; the text budget is corrected.

## Impact

- Code: one new data file, `src/pages/automatizaciones.astro` and one entry in `src/data/page-freshness.ts`.
- Tests: `tests/google-reviews-production-build.test.js` and `tests/automatizaciones-template.test.js`.

## Out of scope

- Other pages with a price, including `/inteligencia-artificial/`, which waits for an owner decision.
- The post of NRD-456 and its link: they ship with that story. The post must say the same about these costs.
- The shared card component `src/components/seo-local/SeoLocalPlans.astro`.
- The 890 and 900 word limits.

## Acceptance criteria

AC1: Dado que miro el precio en /automatizaciones/, cuando leo la nota que lo acompaña, entonces encuentro el texto aprobado, palabra por palabra, además de la nota actual.

AC2: Dado que miro el precio a 320 px, a 375 px y en escritorio, cuando leo el aviso, entonces se lee entero en la tarjeta del precio, sin scroll horizontal y sin tener que desplegar nada.

AC3: Dado que comparo el resto de la página, cuando se publica el cambio, entonces el precio, el título y la descripción para buscadores no cambian.

AC4: Dado que alguien quita el aviso por error, cuando se ejecutan las pruebas, entonces una falla.

AC5: Dado que la página lleva el aviso y el enlace al post de NRD-456, cuando se ejecutan las pruebas con la valoración de Google visible, entonces la página no supera las 890 palabras.
