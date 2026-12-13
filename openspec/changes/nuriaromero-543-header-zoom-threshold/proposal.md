## Why

Bug [NRD-543](https://nuriaromerodev.atlassian.net/browse/NRD-543), found by QA on NRD-487: with text at 200 % in a 1344 to 1439 px window the header already shows its desktop menu, but «Reservar» ends past the right edge of the window and of the bar, and keyboard focus lands on it outside the window (WCAG 2.2 AA 1.4.4, 1.4.10, 2.4.11). The single `42rem` container threshold of `site-header` is below the room the bar really needs: about 43.1rem below 1024 px and about 45.1rem from 1024 px, measured in root `rem` at every text size (the root is 17 px, not 16 px).

## What Changes

- The header switch gets one container threshold per viewport band: `42.5rem` from 768 to 1023 px and `46rem` from 1024 px, each above the bar's measured need in its band, so every bar control stays inside the window and inside the bar at 125-200 % text by either method; otherwise the menu button shows.
- At 100 % text nothing changes: a 768 px window with a classic scrollbar (42.68rem of content box) still shows the desktop menu, and from 1024 px the content box is at least 57.7rem.
- The comments in `src/components/Header.astro` record the real measurement and the reason of each threshold.
- `tests/header-text-zoom.test.js` pins both thresholds, the 768 px classic-scrollbar fit and the measured needs.

## Capabilities

### New Capabilities

- none

### Modified Capabilities

- `site-header`: the switch requirement uses one threshold per viewport band; the wide-window scenario covers 125-200 % text from 900 to 1440 px; the mechanism scenario names the two container queries.

## Impact

- `src/components/Header.astro` (style block), `tests/header-text-zoom.test.js`.
- No markup, copy, data, SEO, dependency or script change. No radical change.
- At 200 % text the header shows the menu button up to a window of about 1520-1620 px (46rem plus the header padding at a 32-34 px root).

## Out of scope

- A `--scale` option or a bar-edge check in `scripts/reflow-sweep.mjs` (intermediate sizes are checked by QA in the browser).
- The drawer requirement and its scenarios, unchanged.
- Page overflow of service pages (NRD-542) and at 768 px (NRD-480).

## Acceptance criteria

NRD-543 is a QA bug: it carries reproduction steps and no `AC` lines. Its expected result, copied verbatim:

Esperado: logotipo, enlaces y «Reservar» dentro de la ventana (WCAG 1.4.4/1.4.10/2.4.11).

The PO's groom comment on NRD-543 adds the criterion for refinement, copied verbatim and covered by SCsite-header-3:

«Dado que el texto está al 125 %, 150 %, 175 % o 200 %, con cualquiera de los dos métodos, entre 1024 y 1440 px, cuando miro la cabecera, entonces el logotipo, los enlaces y «Reservar» quedan dentro de la ventana, o se muestra el botón del menú».
