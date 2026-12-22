## Why

Story [NRD-623](https://nuriaromerodev.atlassian.net/browse/NRD-623). Since NRD-304 and NRD-444 a post table that does not fit scrolls inside its own container (`.table-scroll`), but nothing shows that it continues: at 320 px the last column is cut at the edge and looks like a defect, and with text at 200 % it is not visible at all.

## What Changes

- A post table that does not fit shows a vertical bar on each side where content is still hidden: right at the start, both in the middle, left at the end.
- A table that fits shows no bar and renders as before.
- The bar is drawn outside the scrolling area, so it never covers table text, and it stays visible in forced-colors mode.
- CSS only: no JavaScript, no new DOM node, no dependency. The markup of the scroll region does not change.
- `DESIGN.md` records the bar as the one exception to "no box-shadows" and as a state indicator, not a second scroll moment.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `blog-post-layout`: ADDED requirement, a table that does not fit shows where it continues.

## Impact

`src/layouts/BlogPostLayout.astro` (style block only), `DESIGN.md` and a new test file, all in layer `app`. It applies to every post with a table, present and future. No change to post content, structured data, URLs, CSP or `package.json`. Not radical.

## Out of scope

- The scroll region markup, its name and its focus behaviour (`src/lib/rehype-table-scroll.mjs`).
- Code blocks (`pre`), which also scroll horizontally.
- Changing the columns, text or layout of any table.
- A replacement hint for browsers without scroll-driven animations (design D5).

## Acceptance criteria

- AC1: Dado un post cuya tabla no cabe a 320 px, con el texto al 100 % o al 200 %, cuando llego a la tabla, entonces veo una pista en el lado donde queda contenido por ver, y el punto más intenso de la pista tiene un contraste de al menos 3:1 con el fondo sobre el que se dibuja (suelo o tarjeta).
- AC2: Dado que desplazo la tabla hasta el final, cuando ya no queda contenido en ese lado, entonces la pista de ese lado desaparece.
- AC3: Dado que la tabla cabe entera en la pantalla, cuando la veo en el móvil o a 1280 px, entonces no aparece ninguna pista y la tabla se ve igual que antes del cambio.
- AC4: Dado que veo una tabla con la pista, cuando la desplazo a cualquier posición (inicio, medio y final), entonces la pista no tapa texto y el texto visible conserva un contraste de al menos 4,5:1.
- AC5: Dado que recorro el post con el teclado o con un lector de pantalla, cuando llego a la tabla, entonces recibe el foco y se anuncia igual que antes, la pista no añade otra parada ni otro anuncio, y `tests/rehype-table-scroll.test.js` pasa sin cambios.
- AC6: No regresión: dado que abro cualquier post con tabla a 320 px con el texto al 200 %, cuando lo leo entero, entonces la página no tiene desplazamiento horizontal (ya cubierto por NRD-304/NRD-444 y `pnpm check:reflow:dist`, que deben seguir pasando).
- AC7: Dado que el usuario activa el modo de alto contraste del sistema (forced-colors), cuando llega a una tabla que no cabe, entonces la pista sigue siendo visible (por ejemplo con un borde en colores del sistema).
