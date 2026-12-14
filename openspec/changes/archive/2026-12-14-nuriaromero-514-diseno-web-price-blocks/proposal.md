## Why

Story [NRD-514](https://nuriaromerodev.atlassian.net/browse/NRD-514): PR #243 (NRD-513) restored the depth of `/diseno-web-sevilla/` and was approved with five optional improvements: the store price in the web types, the rhythm of the blocks, repeated ideas, the zones list and the byline. Google's AI answer for «diseño web sevilla» (SEO report 2026-12-10) cites price ranges, delivery times and who owns the domain and hosting, so those stay; the page needs the store's «desde» price where businesses compare web types, the domain and hosting ownership said once instead of six times, its own zones list and a byline that is not boilerplate. The living spec `diseno-web-page` is also stale: it still says 1,000-1,200 words and an older section order.

## What Changes

- The «Tienda online» web type shows the store's starting price from `src/data/store-offer.ts` (`STORE_FROM`, the price `/tienda-online-sevilla/` shows) with its final-price note (`STORE_FINAL_PRICE_NOTE`) and a concrete sentence instead of «con su propia página, su alcance y su precio».
- Domain and hosting ownership is developed only in the «La web es tuya» item of the programmer section; short mentions stay only in the bento tile title and in the advice to ask for the quote in writing. The starting point, the bento answer, the tile text and two FAQ answers lose it.
- The zones block lists a shorter subset of `SERVICE_ZONES`, defined in `src/data/service-zones.ts`, with its own design-web sentence; `/seo-local-sevilla/` keeps the full list.
- The byline links to `/sobre-mi/` with a new sentence.
- A test pins that no two consecutive sections share a list form (bullets, numbered steps, cards, zone chips); the current order already meets it and is kept.
- The living spec gets the current section order, the 1,850-2,150 word budget and the store price rule.

## Capabilities

### New Capabilities

- none

### Modified Capabilities

- `diseno-web-page`: section order and list-form rhythm, word budget 1,850-2,150, store price in the web types; new rules for domain and hosting ownership, the page's own zones and the byline.

## Impact

- `src/pages/diseno-web-sevilla.astro`, `src/data/services.ts` (`disenoWeb` benefits and two FAQ answers, which also feed the FAQPage JSON-LD), `src/data/service-zones.ts`, `tests/diseno-web-template.test.js`.
- No price changes, no new page, no URL change, no dependency. `/seo-local-sevilla/` and the shared `seo-local` components are not touched. No radical change.

## Out of scope

- Any price change (`STORE_FROM`, `149 €`, `399 €` stay as published).
- Reordering or replacing sections, or new components.
- `/seo-local-sevilla/`, `/tienda-online-sevilla/` and the shared `src/components/seo-local/*` components.
- The hero title «Tu web, hecha a medida y a tu nombre» (it does not mention the domain or the hosting).

## Acceptance criteria

AC1: Dado que visito /diseno-web-sevilla/, cuando leo el tipo «Tienda online» de la sección de tipos de web, entonces veo su precio «desde», el mismo que muestra /tienda-online-sevilla/, y una frase concreta en lugar de «con su propia página, su alcance y su precio».
AC2: Dado que recorro la página de arriba abajo, cuando paso de una sección a la siguiente, entonces no hay dos secciones seguidas que presenten su contenido con la misma forma de lista (viñetas, pasos numerados, fichas o etiquetas de zona), tampoco entre el proceso y los tipos ni entre freelance, zonas y planes.
AC3: Dado que leo la página entera, cuando busco la idea de que el dominio y el hosting quedan a mi nombre, entonces aparece desarrollada en un solo sitio (el bloque «La web es tuya» o la respuesta de la pregunta frecuente, a elección del diseño), como mención corta de 12 palabras o menos solo en el título de la ficha de ventajas y en el consejo de pedir el presupuesto por escrito, y en ningún otro sitio; el plazo de entrega y ese consejo siguen en la página.
AC4: Dado que leo el bloque de zonas, cuando lo comparo con el de /seo-local-sevilla/, entonces su lista es más corta, solo nombra zonas que ya publica el sitio y tiene al menos una frase propia sobre diseño web.
AC5: Dado que leo la presentación, cuando llego al enlace a sobre mí, entonces la frase no es «Puedes conocer mi trayectoria en sobre mí».
AC6: Dado que el cambio está terminado, cuando se cuentan las palabras visibles de la página, entonces están entre 1850 y 2150, y no cambia ningún precio publicado.
AC7: Dado que leo los textos de la página que hablan de precio cerrado, cuando llego al precio de la tienda online, entonces se presenta como precio «desde» con su nota, y ningún texto dice ni da a entender que el precio de la tienda es cerrado.
AC8: Dado que el cambio está terminado, cuando visito /seo-local-sevilla/, entonces muestra las mismas zonas y el mismo número de palabras visibles que antes del cambio.
