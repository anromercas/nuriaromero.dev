## Why

Story [NRD-487](https://nuriaromerodev.atlassian.net/browse/NRD-487): with text at 200 % between 768 and 1024 px the fixed desktop header is wider than the window, so «Reservar» and the last menu links sit past the right edge, cannot be reached by scrolling and get keyboard focus while invisible (WCAG 2.2 AA 1.4.4, 1.4.10, 2.4.11). The header switches to the menu button by viewport pixels (Tailwind `md`, 768 px), not by how much room its text needs.

## What Changes

- The header shows the desktop menu and the «Reservar» bar button only when the viewport is at least 768 px wide (as today) **and** the header has at least `42rem` of inline room, measured with a CSS `@container` query on the `<header>` in the component `<style>`. `rem` in a container query follows the root font size, so both ways of doubling text (browser font setting and `html { font-size: 200% }`) switch the header to the menu button. At 100 % nothing changes: `42rem` (672 px) is always available from 768 px.
- The drawer and its overlay stop depending on `md:hidden`; while closed they are already invisible and unfocusable. The drawer's booking label keeps its wrapping layout inside the drawer at any width.
- `header-mobile-menu.js` closes the open drawer when the menu button stops being rendered (a `ResizeObserver` on the button) instead of on the 768 px `matchMedia` change, so a text-size change closes it too, and re-attaches after a View Transitions swap.
- `scripts/reflow-sweep.mjs` gains `--header` (measures every visible header control and the opened «Servicios» dropdown links against the viewport; default widths 768, 1024 and 1280) and `--font root|browser` (text doubled through `html` font size or through the browser's default font size).
- A static test pins the mechanism (container, threshold range, no viewport-only switch, observer in the script).

## Capabilities

### New Capabilities

- `site-header`: when the header shows its desktop menu or its menu button, and how the drawer follows that switch.

### Modified Capabilities

- `reflow-sweep`: the QA sweep also measures the header controls and can double the text through the browser font size.

## Impact

- `src/components/Header.astro`, `src/scripts/header-mobile-menu.js`, `scripts/lib/reflow-sweep.mjs`, `scripts/reflow-sweep.mjs`; tests `tests/header-text-zoom.test.js` (new), `tests/header-booking-cta.test.js`, `tests/reflow-sweep.test.js`.
- No new dependency (no `@tailwindcss/container-queries`, no Playwright), no markup or copy change, no data or SEO impact, no radical change.
- At 200 % the header shows the menu button up to a viewport of about 1400 px (a `42rem` content box is 1344 px at 32 px, plus the header padding); the desktop bar returns above that.

## Out of scope

- The hero mockup and other page sections at 200 % (other sprint stories).
- Restyling the drawer or the desktop bar; changing the `lg:px-3.5` link padding or the logo.
- Running the sweep in CI (it stays a QA tool).
- Browsers without container query support: they keep the menu button at every width (functional fallback, not a goal).

## Acceptance criteria

AC1: Dado que abro cualquier página pública entre 768 y 1280 px de ancho con el texto al 200 %, tanto con el tamaño de letra del navegador al doble como con el tamaño de letra de la página al doble, cuando miro la cabecera, entonces el logotipo, todos los enlaces del menú, los enlaces del desplegable de Servicios al abrirlo y el botón «Reservar» se ven completos dentro de la ventana (o están en un menú desplegable que se abre desde un botón visible).
AC2: Dado que el texto está al 200 % en esos anchos, con cualquiera de los dos métodos, cuando recorro la cabecera con el teclado, entonces cada elemento que recibe el foco, incluidos los enlaces del desplegable de Servicios, se ve dentro de la ventana.
AC3: Dado que el texto está al 100 % a 1280, 768, 375 y 320 px, y al 200 % a 375 y 320 px, cuando comparo la cabecera con la de antes del cambio, entonces se ve y funciona igual.
AC4: Dado que el cambio está terminado, cuando se ejecutan las pruebas y las comprobaciones automáticas del sitio, entonces todas pasan, incluida una comprobación nueva que, con el texto al 200 % a 768, 1024 y 1280 px, falla si algún elemento de la cabecera queda fuera de la ventana, y que fallaba antes del cambio.
AC5: Dado que a 900 px con el texto al 200 % la cabecera muestra el botón del menú, cuando lo abro, entonces el cajón se abre, el foco del teclado queda dentro de él, y se cierra con Escape devolviendo el foco al botón.
AC6: Dado que el cajón está abierto, cuando el tamaño del texto o el ancho de la ventana cambian y la cabecera vuelve a mostrar el menú de escritorio, entonces el cajón se cierra y la página deja de estar bloqueada.
