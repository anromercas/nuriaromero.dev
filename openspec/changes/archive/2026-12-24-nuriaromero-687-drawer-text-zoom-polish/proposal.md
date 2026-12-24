# Proposal

## Why

NRD-687: https://nuriaromerodev.atlassian.net/browse/NRD-687

NRD-685 made the mobile drawer fit with the text at 200 %. Its review left four improvements in the same drawer. At 200 % the booking button takes three or four lines and its full rounding turns it into a large oval. The Servicios button is always called «Mostrar submenú de Servicios», also when the submenu is open. The spacing caps are repeated nine times in the markup. No test covers visible focus or folding the submenu back.

## What Changes

- The drawer's booking button gets a fixed corner radius of 24 px. At 100 % text it still looks like the site-wide pill.
- The Servicios button of the drawer is always named «Submenú de Servicios»; `aria-expanded` gives its state.
- The three spacing caps and the radius are declared once, as custom properties of the drawer, with a comment that says where each value comes from.
- New tests measure the drawer in Chrome, with real keys, instead of pinning class strings.

No radical change: no new dependency, no visible copy change, no public URL change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `site-header`: adds the shape of the drawer's booking button at any text size, and the single source of the drawer's caps.
- `site-navigation`: adds the accessible name of the drawer's Servicios button, its keyboard behaviour at 200 % text and its measured touch areas.

## Impact

- Code: `src/components/Header.astro` only. `BookingButton.astro` does not change.
- Tests: a new story test file, and edits to three existing ones.
- Docs: one sentence in `DESIGN.md`.

## Out of scope

- The 26 px caps of the plan cards (`src/components/seo-local/SeoLocalPlans.astro`, `src/components/services/PricingCard.astro`).
- The accessible name of the booking button below 370 px, which does not match its visible text: NRD-709.
- Whether the drawer fits on every page, and the button that opens the menu at 200 %: measured by NRD-587.

## Acceptance criteria

AC1: Dado el menú móvil abierto con el texto al 200 %, cuando miro el botón de reserva, que a 320 px dice «Reserva una sesión» y a 375 px «Reserva una primera sesión», entonces el radio visible de sus esquinas es de 24 px como máximo, no crece con el tamaño del texto, y todo su texto queda dentro del botón.

AC2: Dado el menú móvil abierto con el texto al 100 % a 320 y 375 px, cuando lo comparo con el de antes del cambio, entonces se ve igual.

AC3: Dado que uso un lector de pantalla, cuando llego al botón de Servicios con el submenú plegado o desplegado, entonces se anuncia siempre como «Submenú de Servicios», con su estado contraído o expandido.

AC4: Dado que uso el menú solo con el teclado y el texto al 200 % a 320 y 375 px, cuando llego al botón de Servicios, lo despliego y lo vuelvo a plegar, entonces en cada paso el control con el foco muestra un contorno o una sombra y queda dentro de la parte visible del cajón, el estado vuelve a contraído, y al avanzar y al retroceder el foco se salta los enlaces del submenú plegado; y una prueba falla si algo de esto deja de cumplirse.

AC5: Dado que mantengo el sitio y cambio uno de los topes de espaciado o el del radio del cajón, cuando edito su valor, entonces lo hago en un único sitio que explica de dónde sale, y todos los elementos del cajón que lo usan cambian a la vez.
