# Proposal

## Why

NRD-607: https://nuriaromerodev.atlassian.net/browse/NRD-607

Five drawer tests in `tests/header-text-zoom.test.js` and one padding test in `tests/header-zoom-gap.test.js` carry `SCsite-header-<n>` ids of scenarios they do not check. A reviewer who follows an id reaches the wrong test, and scenarios 10, 11 and 12 look untested although they have tests.

## What Changes

- Seven test titles get the ids of the scenarios they check, counted in the order of `openspec/specs/site-header/spec.md`. Two of them end with no `site-header` id.
- No assertion, helper, test, spec or source file changes. No radical change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. No requirement changes, so `.openspec.yaml` sets `skip_specs: true`.

## Impact

Test titles in two files of the `app` layer. Nothing reaches the built site.

## Out of scope

- Renumbering, reordering or editing the scenarios of `site-header` (D1).
- New, moved or changed assertions, including a stronger test for any scenario.
- The `NRD-<story> criterion <n>` words that NRD-588 put in the titles.
- Changing `story-trace.mjs`, which belongs to the team-harness plugin.

## Acceptance criteria

AC1: Dado que ejecuto el informe de trazabilidad (story-trace.mjs del plugin) sobre develop, cuando leo los escenarios de site-header, entonces cada escenario del 1 al 12 sale reclamado por al menos una prueba, y ningún id aparece en dos ficheros salvo que ambas comprueben lo mismo; los ids de todas las pruebas de site-header en tests/header-text-zoom.test.js y tests/header-zoom-gap.test.js corresponden a lo que comprueban.
AC2: Dado la prueba de que la cabecera tiene el mismo margen a 375, 768, 1024 y 1280 px (criterio 4 de NRD-555, tests/header-zoom-gap.test.js), cuando leo su título, entonces no nombra ningún escenario que no compruebe (escenario 4, o sin id si ya lo reclama header-text-zoom.test.js).
AC3: Dado que ejecuto todas las pruebas del proyecto, cuando terminan, entonces pasan todas, hay el mismo número de pruebas que antes y cada una hace las mismas comprobaciones.
