## Why

Story [NRD-485](https://nuriaromerodev.atlassian.net/browse/NRD-485) (M1, epic NRD-2, NRD Sprint 33). WCAG 2.2 AA 1.4.4 and 1.4.10 (PRD section 10, usable from 320 px). The TL sweep of 2026-12-09 (build of `develop` at 1f36567, `html { font-size: 200% }`, 320 and 375 px) found template sections wider than the viewport: the real-proof section `src/components/seo-local/RealProof.astro` and the project cards of `src/components/Projects.astro` in both variants (`legacy` with the unwrapped tag list at `Projects.astro:188`, `ink` on `/portfolio/` and `/sobre-mi/`); the Google review quote of `RealProof.astro:28-51`, rendered only in production builds (`src/lib/google-reviews.ts:79-80`); the grid of `src/components/seo-local/ReviewBento.astro:61-65` at 320 px on 8 pages; the listing mock `ListingMock.astro` in the hero of `/seo-local-sevilla/`; the related-links navigation `SeoLocalRelated.astro` and the closing of `/404`; the `em.tpl-accent` headlines of `/blog/` and `/inteligencia-artificial/`.

Series: last of NRD-478 → NRD-484 → NRD-485; blocked by both. Its AC5 closes the original criterion of NRD-478 ("any public page") for the non-parked pages. Edit surfaces: this change edits no file of NRD-478 or NRD-484. It relies on NRD-478 for three things: the `template.css` break rule (accent headlines), the closing grid (`SeoLocalClosing`, `/404` closing) and the QA sweep `scripts/reflow-sweep.mjs`; and on NRD-484 for the long content text that AC5 sweeps.

## What Changes

- `RealProof.astro`: `.proof` and `.quote` get an explicit `minmax(0, 1fr)` column below 768 px; the quote text breaks a word that does not fit; the author and the "Ver todas las reseñas en Google" link may break inside when they do not fit.
- `Projects.astro`: `ink` variant: `.ink-projects` and `.ink-project` get the explicit single column below 768 px, the card body breaks long words and the "Visitar <host>" links may break inside; `legacy` variant: the tag list wraps (`flex-wrap`) and the title breaks long words.
- `ReviewBento.astro`: `.bento` base track `1fr` becomes `minmax(0, 1fr)`.
- `ListingMock.astro`: `.body` gets the explicit single column, the rating row wraps, name and category break long words.
- `SeoLocalRelated.astro`: each link pill is at most the row width and may break inside.
- Added after the AC5 sweep of 2026-12-09 (developer question, tasks 1.1-1.3 done): `SeoLocalPlans.astro` (plan head, plan name, plan items), `StoreScope.astro` (scope grid and items) and `SeoLocalFaq.astro` (question beside its indicator) get shrinkable tracks and flex items (D8); `SeoLocalAgencia.astro` and `SeoLocalProcess.astro` get the explicit single column and break long words, `BentoTile.astro` breaks its link, and the career list of `src/pages/sobre-mi.astro` wraps the role below the year when both do not fit (D9).
- Added after the AC5 sweep at the head of task 1.5 (developer question): the hero subtitle of `SeoLocalHero.astro` breaks a word that does not fit ("automatizaciones" on `/sobre-mi/` at 320 px), the only offender left in a non-parked page (D10).
- Accent headlines (`em.tpl-accent`) and the `/404` closing: no code here, covered by NRD-478 (D1, D2 of its design); this change verifies them and pins them with a regression test.
- At 100 % text nothing moves: every rule only acts on content that would overflow.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-template`: seven ADDED requirements (real proof and project cards; review bento grid; listing mock, related links and accent headlines; non-parked pages fit the viewport with text at 200 %; pricing plans, store scope and FAQ questions; comparison, process, bento tile link and career list; template hero subtitle).

## Impact

- Code: `src/components/seo-local/RealProof.astro`, `src/components/Projects.astro`, `src/components/seo-local/ReviewBento.astro`, `src/components/seo-local/ListingMock.astro`, `src/components/seo-local/SeoLocalRelated.astro`, `src/components/seo-local/SeoLocalPlans.astro`, `src/components/tienda-online/StoreScope.astro`, `src/components/seo-local/SeoLocalFaq.astro`, `src/components/seo-local/SeoLocalAgencia.astro`, `src/components/seo-local/SeoLocalProcess.astro`, `src/components/seo-local/BentoTile.astro` (tile link rule only), `src/pages/sobre-mi.astro` (career list styles only), `src/components/seo-local/SeoLocalHero.astro` (subtitle rule only), new test `tests/section-reflow.test.js`. Layer `app` only.
- No dependency, copy, proof, URL, structured data or CI change. Not radical.

## Out of scope

- 768 px with text at 200 % (NRD-480).
- Parked pages: the four `web-para-*-sevilla` and `/seo-para-clinicas-capilares-sevilla/` (NRD-486).
- Hero (except its subtitle break rule, D10), update date, booking button, closing grid, template typography and the sweep tool (NRD-478); legal text, contact email and post title (NRD-484).
- `BentoTile.astro` beyond its link rule (the sweep located the tile overflow in the `ReviewBento` grid; only the tile link needs a break rule, D9).
- The offender list of `scripts/reflow-sweep.mjs` (NRD-478), which the closed off-canvas `#mobile-menu` fills; the page width it measures, which decides AC5, is correct.

## Acceptance criteria

AC1: Dado que abro a 375 px o a 320 px con el texto al 200 % una página con la sección de proyectos reales, cuando la recorro, entonces ni el titular ni ninguna tarjeta de proyecto es más ancha que la ventana y su texto se lee entero.
AC2: Dado que abro a 375 px o a 320 px con el texto al 200 % una página con la rejilla de tarjetas de servicios, cuando la recorro, entonces ninguna tarjeta es más ancha que la ventana y su texto se lee entero.
AC3: Dado que abro la página de SEO local en Sevilla, la página de error y el blog a 375 px o a 320 px con el texto al 200 %, cuando miro la maqueta de ficha de Google, la navegación a páginas relacionadas y los titulares destacados, entonces ninguno es más ancho que la ventana y su texto se lee entero.
AC4: Dado que el texto está al 100 % a 1280 px y a 375 px, cuando comparo cada página con la de antes del cambio, entonces conserva el mismo contenido, el mismo orden y la misma maquetación.
AC5: Dado que esta historia y las dos que la bloquean están terminadas, cuando abro cualquier página pública que no esté aparcada a 375 px o a 320 px con el texto al 200 % y la recorro entera, entonces su ancho total no supera el ancho de la ventana.
AC6: Dado que el cambio está terminado, cuando se ejecutan las pruebas y las comprobaciones automáticas del sitio, entonces todas pasan, incluida una prueba nueva que fallaba antes del cambio.
AC7: Dado que una página de la sección de proyectos reales muestra la cita de una reseña de Google, cuando la abro a 375 px o a 320 px con el texto al 200 %, entonces ni la cita, ni su autor, ni el enlace a todas las reseñas son más anchos que la ventana y se leen enteros.
