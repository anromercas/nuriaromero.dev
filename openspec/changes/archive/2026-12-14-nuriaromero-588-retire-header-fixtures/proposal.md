## Why

Story [NRD-588](https://nuriaromerodev.atlassian.net/browse/NRD-588). Since NRD-553 the required `verify` check measures the real header with the text at 200 % (`check:reflow:dist`). `tests/header-text-zoom.test.js:124-134` still compares the CSS thresholds with bar widths measured by hand on 2026-12-13 (`43.07rem`, `45.07rem`), and `src/components/Header.astro:272-281` cites them: those constants go stale with any copy, logo or spacing change and cannot see a rule the cascade overrides. The living `ci-verify` scenario "A header that pushes «Reservar» out of the window fails the check" (`openspec/specs/ci-verify/spec.md:88-91`) cannot happen: with the text at 200 % the container query of 46rem hides «Reservar» at every width up to 1280 px (`Header.astro:311`). Between 125 % and 175 % the bar is shown and nothing measures it in CI.

## What Changes

- `check:reflow:dist` chains a second sweep after today's 200 % pass: `--header --pill --widths 1280 --font browser --text 150 --skip-parked`, so a control that leaves the header pill (including «Reservar») at 150 % and 1280 px fails `verify`, inside the same 5-minute step.
- The source test with hand-measured bar widths is removed, with any other hand-measured width NRD-555 leaves; the threshold pins of the CSS and the classic-scrollbar test (`SCsite-header-2`, covered by NRD-555) stay.
- The header comment no longer cites retired measures.
- `tests/header-text-zoom.test.js` names its criteria in words, so this story's trace is claimed only by its own test file.
- `ci-verify` delta: the requirement "Verify measures reflow with the text at 200 % on the build" is REMOVED and re-ADDED as "Verify measures reflow at 200 % and the header pill at 150 % on the build" (OpenSpec cannot drop a scenario from a MODIFIED requirement): the impossible «Reservar» scenario is replaced by the logo or menu button at 200 %, a scenario for the 150 % pill pass is added, and the other seven scenarios are kept word for word.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ci-verify`: the reflow check describes the header cases that can happen and adds a pill pass at 150 %.

## Impact

`package.json` (script `check:reflow:dist` only), `tests/header-text-zoom.test.js`, `tests/reflow-ci.test.js`, `src/components/Header.astro` (comment only), new `tests/nrd-588-header-reflow-ci.test.js` (layer `app`). `.github/workflows/ci.yml` is unchanged (it runs `pnpm check:reflow:dist`). No dependency. Not radical.

## Out of scope

- The header thresholds themselves and their guard (NRD-555).
- The open mobile drawer (NRD-587).
- Other text sizes or widths in CI beyond the 150 % pass at 1280 px.

## Acceptance criteria

- AC1: Dado que CI ya mide la cabecera con el texto al 200 % (NRD-553), cuando cambio el copy de la cabecera sin que ningún control visible salga de la ventana, entonces ninguna prueba me pide actualizar una medida copiada a mano.
- AC2: Dado un cambio que saca de la ventana el logo o el botón de menú con el texto al 200 % a 320, 375, 768, 1024 o 1280 px, cuando se ejecuta la comprobación de CI, entonces sigue fallando y nombra el ancho y el control.
- AC3: Dado que ejecuto todas las pruebas del proyecto, cuando terminan, entonces pasan todas salvo las retiradas, que ya no existen.
- AC4: Dado que leo la especificación de la comprobación de CI y los comentarios de la cabecera, cuando reviso el caso de la cabecera alargada, entonces describen el logo o el botón de menú con el texto al 200 %, no «Reservar» a 1024 px, y no citan ninguna medida retirada.
- AC5: Dado un cambio que saca un control de la píldora de la cabecera, también «Reservar», con el texto al 150 % y la ventana a 1280 px, cuando se ejecuta la comprobación de CI, entonces falla y nombra el ancho y el control, y la comprobación completa sigue terminando en 5 minutos como máximo.
- AC6: Dado que ejecuto en la rama de esta historia el informe de trazabilidad, cuando lo leo, entonces sus criterios y escenarios solo salen reclamados por pruebas escritas para esta historia.
