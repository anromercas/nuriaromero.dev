## Why

Story [NRD-480](https://nuriaromerodev.atlassian.net/browse/NRD-480): a Seville business owner reading the site on a tablet with enlarged text must not scroll sideways at 768 px (WCAG 2.2 AA 1.4.4, PRD section 10). The QA evidence of 2026-12-08 (856-931 px page width at 768 px) is stale: NRD-478, NRD-484, NRD-485, NRD-542, NRD-543, NRD-546 and NRD-547 have merged since.

Measured on 2026-12-14 on a build of `origin/develop` at `a838603` with `node scripts/reflow-sweep.mjs --dist <build> --widths 768`, then with `--font browser`, then with `--header`: all 27 swept pages (26 sitemap pages plus `/404.html`, parked pages included) report a page width of 768/768 and the sweep exits 0 in all three runs. Nothing on the site overflows at 768 px any more, by either way of doubling the text, the 404 included.

What is missing is the guard: the sweep QA runs on every text-zoom story checks only 320 and 375 px by default, so a 768 px regression would go unnoticed unless someone remembers `--widths 768`. Nor does the living spec of `page-template` state the 768 px, 404 and browser-font promise this story makes.

## What Changes

- `scripts/lib/reflow-sweep.mjs`: the default page widths of the sweep become `320, 375, 768` (`--header` keeps its own `768, 1024, 1280` default, `--widths` still wins).
- `tests/reflow-sweep.test.js`: a new test pins the 768 px default (it fails on the current source), and the existing defaults test is updated to the new array.
- The `page-template` requirement "Non-parked public pages fit the viewport with text at 200 %" extends to 768 px, to `/404.html` and to the browser font size doubled to 32 px.
- No site source changes: no page, layout, component, style, copy, data or SEO change.

## Capabilities

### New Capabilities

- none

### Modified Capabilities

- `page-template`: the non-parked fit requirement covers 320, 375 and 768 px, the 404 page and the browser font size at 32 px; the 100 % comparison covers 1280, 768 and 375 px.
- `reflow-sweep`: the default page widths are 320, 375 and 768 px.

## Impact

- `scripts/lib/reflow-sweep.mjs` (`parseArgs` default), `tests/reflow-sweep.test.js`.
- A default sweep now takes about 50 % longer (27 more page loads). The sweep stays out of CI.
- No dependency, no CI change, no radical change.

## Out of scope

- Parked pages (the four `web-para-*-sevilla` and `/seo-para-clinicas-capilares-sevilla/`, NRD-486); they also fit at 768 px today, but the promise is not extended to them.
- 1024 and 1280 px page overflow (NRD-542, done) and the header bar (NRD-487, NRD-543, done).
- Running the sweep in CI (it needs a local Chrome, `reflow-sweep` spec).
- Intermediate text sizes (125-175 %) and widths other than 768 px.

## Acceptance criteria

AC1: Dado que abro cualquier página pública que no esté aparcada a 768 px de ancho con el texto al 200 %, cuando recorro la página entera, entonces no hay desplazamiento horizontal: su ancho total no supera el ancho de la ventana.
AC2: Dado que el texto está al 100 % a 1280 px, 768 px y 375 px, cuando comparo cada página con la de antes del cambio, entonces conserva el mismo contenido, el mismo orden y la misma maquetación.
AC3: Dado que el cambio está terminado, cuando se ejecutan las pruebas y las comprobaciones automáticas del sitio, entonces todas pasan, incluida una prueba nueva que fallaba antes del cambio.
AC4: Dado que llego a la página de error 404 a 768 px de ancho con el texto al 200 %, cuando recorro la página entera, entonces su ancho total no supera el ancho de la ventana.
AC5: Dado que subo el tamaño de letra del navegador al doble (32 px) en lugar de ampliar el texto de la página, cuando abro a 768 px las páginas del AC1, entonces su ancho total tampoco supera el ancho de la ventana.
