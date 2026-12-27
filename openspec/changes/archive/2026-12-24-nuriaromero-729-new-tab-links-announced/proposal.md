# Proposal

## Why

NRD-729: https://nuriaromerodev.atlassian.net/browse/NRD-729

Some links of the site open a new tab and end their accessible name with «(se abre en una pestaña nueva)»: the ink project cards, LinkedIn on `/contacto/`, the review link of the form and the preferred source link of the posts. The others open a new tab without saying so, among them the booking button, which is the main conversion. WCAG 2.2 AA does not require the notice; this makes the site consistent.

## What Changes

- Every link that opens a new tab ends its accessible name with «(se abre en una pestaña nueva)»: the booking buttons, the WhatsApp button, LinkedIn and GitHub in the footer, Google Maps, the Google reviews link, the AEPD link of `/privacidad/` and the «Preview» links of the old project cards.
- The WhatsApp button keeps its tooltip, and its accessible description stops repeating its name.
- A test reads the names from Chrome on every built page, parked pages included, and fails with the page and the link target when the notice is missing.

No radical change: no new dependency, no visible change, no URL change. `/privacidad/` gets one attribute on one link; its legal text does not change.

## Capabilities

### New Capabilities

- `new-tab-links`: what a link that opens a new tab says to a screen reader, and the check that guards it.

### Modified Capabilities

None. The booking button requirement of `page-template` still holds as written: the name contains the visible text, the label markup is unchanged and the default button has no `aria-label`.

## Impact

- Code: one new component, one new data file and seven edited files under `src/`.
- Tests: a new story test file, one case added to the production build test of the Google reviews.
- Word budgets: unchanged on every page; no limit moves.

## Out of scope

- Opening these links in the same tab, a visible icon, or the legal text of `/privacidad/`.
- The content or the offer of the parked pages: they only receive the notice.
- The four links that already carry the notice: their markup stays.
- `src/components/LocalTrustStatus.astro`, which no page uses.

## Acceptance criteria

AC1: Dado cualquier botón de reserva, también el de la cabecera y el del menú móvil, cuando un lector de pantalla lee su nombre a 320, 369, 370 y 1280 px, entonces el nombre contiene el texto que se ve a ese ancho y termina con «(se abre en una pestaña nueva)».

AC2: Dado el botón flotante de WhatsApp, los enlaces a LinkedIn, GitHub, Google Maps, las reseñas de Google y la Agencia Española de Protección de Datos, y los enlaces «Preview» de las tarjetas de proyecto antiguas, cuando un lector de pantalla lee su nombre, entonces termina con el mismo aviso.

AC3: Dado que cualquier página construida, también las aparcadas, tiene un enlace que abre una pestaña nueva y cuyo nombre accesible no termina con el aviso, cuando se ejecutan las pruebas, entonces fallan y dicen la página y el destino del enlace. Una prueba lo demuestra quitando el aviso a un enlace.

AC4: Dado el cambio terminado, cuando comparo esos enlaces con los de antes a 320, 375 y 1280 px, entonces su texto visible, su tamaño y su destino son los mismos.

AC5: Dado el cambio terminado, cuando se ejecuta la comprobación de palabras por página (check-seo-17), entonces pasa sin subir límites, sin excluir el aviso del recuento y sin recortar textos de las páginas.
