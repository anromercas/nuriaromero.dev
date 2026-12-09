## Why

Story [NRD-478](https://nuriaromerodev.atlassian.net/browse/NRD-478) (M1, epic NRD-2, NRD Sprint 33). WCAG 2.2 AA 1.4.4 and 1.4.10 are a non-functional requirement of the PRD (section 10, usable from 320 px). The TL sweep of 2026-12-09 (build of `develop` at 1f36567, headless Chrome, `html { font-size: 200% }`, 27 public pages at 320 and 375 px) found 22 pages wider than the viewport. This story owns the shared template pieces with the largest reach: the template hero (`src/components/seo-local/SeoLocalHero.astro:49`, 14 pages), the update date (`src/components/PageUpdated.astro:27`, `white-space: nowrap`), the "Reserva una primera sesión" button (`src/components/BookingButton.astro`, 478 px wide at 375 px) and the display typography of `src/styles/template.css`, plus the QA sweep tool `scripts/reflow-sweep.mjs` that the whole series (NRD-478, NRD-484, NRD-485, NRD-480) uses.

Series: NRD-484 (long content text) and NRD-485 (template sections) were split from this story by origin. Edit surfaces are disjoint: NRD-484 touches none of the files of this change; NRD-485 depends on this change (it relies on the `template.css` rule and the closing grid of D1/D2) but edits none of its files.

## What Changes

- `src/styles/template.css`: the keyword heading, display title and direct answer classes (`.tpl-kw`, `.tpl-display`, `.tpl-answer`) break a word that does not fit its line (`overflow-wrap: break-word`).
- `SeoLocalHero.astro` and `SeoLocalClosing.astro`: their grid gets an explicit single `minmax(0, 1fr)` column below 768 px, so the track can no longer grow to the min-content width of a long word or the button.
- `PageUpdated.astro`: the label drops `white-space: nowrap` and wraps between words when it does not fit.
- `BookingButton.astro`: the button may wrap its label (`flex-wrap`, `max-w-full`, `text-center`); markup, label and `aria-label` stay as they are.
- New QA tool `scripts/reflow-sweep.mjs` (CLI) with its pure helpers in `scripts/lib/reflow-sweep.mjs`: serves `dist/` locally, drives the installed Chrome over the DevTools protocol with Node's built-in `WebSocket`, sets the text to 200 % and reports, for every public page at 320 and 375 px, the page width against the viewport width and the widest overflowing elements. Not part of CI.
- At 100 % text nothing moves: `break-word` and `minmax(0, 1fr)` only act when content would overflow.

## Capabilities

### New Capabilities

- `reflow-sweep`: QA measurement of page width against viewport width with text at 200 %.

### Modified Capabilities

- `page-template`: two ADDED requirements (template hero, closing and display text stay inside the viewport with text at 200 %; the update date and the booking button wrap inside the viewport).

## Impact

- Code: `src/styles/template.css`, `src/components/seo-local/SeoLocalHero.astro`, `src/components/seo-local/SeoLocalClosing.astro`, `src/components/PageUpdated.astro`, `src/components/BookingButton.astro`, new `scripts/reflow-sweep.mjs` and `scripts/lib/reflow-sweep.mjs`, new tests `tests/template-reflow.test.js` and `tests/reflow-sweep.test.js`, updated `tests/page-freshness.test.js`. Layer `app` only.
- No runtime dependency (the sweep uses the installed Chrome and Node built-ins only), no copy, URL, structured data or CI change. Not radical.

## Out of scope

- 768 px with text at 200 % (NRD-480).
- Long words in legal pages, the contact email and the post title (NRD-484).
- Real-proof section, project cards, review bento grid, listing mock, related-links navigation (NRD-485).
- Niche `ServiceLayout` pages and `/seo-para-clinicas-capilares-sevilla/` (NRD-486, parked).
- Running the sweep in CI.

## Acceptance criteria

AC1: Dado que abro cualquier página pública a 375 px o a 320 px de ancho con el texto al 200 %, cuando miro el hero, la fecha de actualización y cada botón «Reserva una primera sesión», entonces ninguno es más ancho que la ventana y su texto se lee entero, en varias líneas si hace falta.
AC2: Dado que el texto está al 100 % a 1280 px y a 375 px, cuando comparo cada página con la de antes del cambio, entonces conserva el mismo contenido, el mismo orden y la misma maquetación.
AC3: Dado que el cambio está terminado, cuando se ejecutan las pruebas y las comprobaciones automáticas del sitio, entonces todas pasan, incluida una prueba nueva que fallaba antes del cambio.
AC4: Dado que QA revisa una historia de esta serie, cuando ejecuta el barrido de medidas sobre el build, entonces obtiene para cada página pública a 320 y 375 px con el texto al 200 % el ancho de la página frente al de la ventana, sin instalar nada nuevo.
