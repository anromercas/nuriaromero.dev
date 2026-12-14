## Why

Bug [NRD-555](https://nuriaromerodev.atlassian.net/browse/NRD-555), joined from three findings on NRD-543 (adversarial, tech-lead design, ux-review and a11y-responsive, `src/components/Header.astro:287-295`). The header switch of `site-header` has three weak spots, none of which puts a control outside the window today:

- The two viewport bands are `@media (min-width: 768px) and (max-width: 1023.98px)` (`Header.astro:294`) and `@media (min-width: 1024px)` (`Header.astro:310`). A browser zoom that leaves the viewport at a fractional width between 1023.98 and 1024 px matches neither band, so the header shows the menu button at 100 % text where 1024 px shows the desktop menu.
- Below 1024 px the container threshold `42.5rem` (`Header.astro:295`) is under the 43.07rem the bar needs, so at the threshold the controls use up to 0.57rem of the bar's right padding.
- The `<header>` keeps `px-3` (25.5 px at the 17 px root, `Header.astro:49`) at every width, so a 768 px window with a 20 px classic scrollbar leaves a content box of exactly 42.5rem: no margin at all.

## What Changes

- The tablet band becomes `@media (width >= 768px) and (width < 1024px)`, the exact complement of `(min-width: 1024px)` from 768 px: every width, fractional or not, falls in one band.
- The tablet container threshold rises from `42.5rem` to `43.1rem`, above the 43.07rem bar need, so a shown bar never uses its own padding.
- From 768 to 1023 px the `<header>` side padding drops from `0.75rem` to `0.25rem` (`px-3 md:px-1 lg:px-3`), so a 768 px window with a classic scrollbar up to about 26 px still has a 43.1rem content box. The bar is centered and narrower than that box whenever it is shown, so nothing moves at 100 % text; at 375 px and from 1024 px the padding is unchanged.
- The comment above the switch in `Header.astro` records the new arithmetic; `tests/header-text-zoom.test.js` follows the new band and threshold, and a new `tests/header-zoom-gap.test.js` pins the gap-free bands, the 20 px scrollbar fit and the bar fit.

## Capabilities

### New Capabilities

- none

### Modified Capabilities

- `site-header`: the switch requirement uses gap-free viewport bands, a `43.1rem` tablet threshold and a narrower tablet header padding; new scenarios for a fractional zoomed width, a 20 px classic scrollbar at 768 px and the bar fit from 768 to 1439 px.

## Impact

- `src/components/Header.astro` (header class and style block), `tests/header-text-zoom.test.js`, new `tests/header-zoom-gap.test.js`.
- No copy, data, SEO, script or dependency change. Media query range syntax needs Chrome 104, Safari 16.4 and Firefox 63, all below what container queries already require. No radical change.
- At 200 % text the tablet band shows the menu button as before (43.1rem is about 1465 px at a 34 px root, beyond the band).

## Out of scope

- Retiring the hand-copied bar measurements (43.07 and 45.07rem) from the tests: NRD-588, which this bug blocks.
- The `46rem` threshold from 1024 px, the drawer requirement and its scenarios, unchanged.
- `scripts/reflow-sweep.mjs` and the CI reflow checks (NRD-553, NRD-588).

## Acceptance criteria

AC1: Dado que el zoom del navegador deja la ventana con un ancho fraccionario entre 1023 y 1024 px y el texto al 100 %, cuando abro cualquier página, entonces veo el menú de escritorio, igual que a 1024 px.
AC2: Dado una barra de desplazamiento clásica de 20 px y el texto al 100 %, cuando abro cualquier página a 768 px, entonces veo el menú de escritorio.
AC3: Dado el texto a cualquier tamaño entre el 100 y el 200 % y una ventana de 768 a 1439 px, cuando se muestra el menú de escritorio, entonces todos sus controles quedan dentro de la píldora de la cabecera.
AC4: Dado el texto al 100 % a 375, 768, 1024 y 1280 px, cuando comparo la cabecera con la de antes del cambio, entonces es igual.
