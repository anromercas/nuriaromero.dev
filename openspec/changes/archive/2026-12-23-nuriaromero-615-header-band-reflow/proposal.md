## Why

Story [NRD-615](https://nuriaromerodev.atlassian.net/browse/NRD-615). CI measures the visible header bar at one point only, 1280 px with the text at 150 %, where the bar can grow by about 107 px before anything fails. A control that leaves the bar on a tablet, or at the narrowest window that shows it, reaches `develop` unnoticed. The header comment and CLAUDE.md do not say what CI measures, one test title cites a retired scenario, the header tests repeat their helpers and the tests of the CI check depend on the order of its passes.

## What Changes

- `check:reflow:dist` measures the bar with the text at 100 % (768 and 1024 px), 125 % (the narrowest window from 768 to 1023 px that shows the bar, 927 px today, and 1024 px) and 150 % (the narrowest window that shows the bar, 1212 px today, instead of 1280 px). The 200 % pass is unchanged.
- New sweep option `--bar`: hides the scrollbar, fails when the mobile menu button shows where the bar is measured, and accepts `tablet-bar` and `desktop-bar` as widths, computed from the header's own CSS.
- `--text` accepts 100, and every `OVERFLOW` line says the text size.
- One reader of the header's CSS blocks and thresholds, shared by the sweep and the header tests; the tests of the passes no longer depend on their order and name what is missing.
- CLAUDE.md, the header comment and the spec state the same measures, and the CI step name cites no percentage.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ci-verify`: RENAMED and MODIFIED "Verify measures reflow at 200 % and the header pill at 150 % on the build" (which passes run and what they measure).
- `reflow-sweep`: MODIFIED "QA chooses the text size with `--text`" (100 %), "The sweep names every overflow at the end" and "The sweep also measures the open details with `--open-details`" (text size in the lines); ADDED `--bar` and the upkeep of the tests.

## Impact

`scripts/reflow-sweep.mjs`, `scripts/lib/reflow-sweep.mjs`, new `scripts/lib/header-bar.mjs`, `package.json` (one script), tests, `CLAUDE.md` and a comment in `src/components/Header.astro` (layer `app`); the step name in `.github/workflows/ci.yml` (infra). No dependency, no visible change on the site. Not radical.

## Out of scope

- Any change to the header's markup, CSS rules or thresholds.
- The pill at 200 % and the open mobile menu in CI (NRD-587).
- The probes of `tests/helpers/published-css.mjs` (NRD-606), which check the switch itself.
- ADR 0011: it does not name the step nor the list of passes, so it needs no amendment.

## Acceptance criteria

- AC1: Dado un cambio que saca un control de la barra de la cabecera en cualquiera de los anchos y tamaños de texto de «Qué mide CI de la barra», cuando se ejecuta la comprobación de CI, entonces falla y nombra el ancho, el tamaño de texto y el control.
- AC2: Dado que ningún control sale de la barra, cuando se ejecuta la comprobación de CI completa, entonces pasa y termina en 5 minutos como máximo.
- AC3: Dado que leo CLAUDE.md, el comentario de la cabecera y la especificación de la comprobación de CI, cuando reviso qué mide CI de la cabecera, entonces los tres dicen los mismos anchos y tamaños de texto que mide la comprobación, y el nombre del paso de CI no cita ningún porcentaje.
- AC4: Dado que leo los títulos de las pruebas de la comprobación de CI, cuando busco un escenario, entonces ningún título cita un escenario retirado de la especificación.
- AC5: Dado que ejecuto todas las pruebas del proyecto, cuando terminan, entonces pasan todas y las pruebas de cabecera comparten un único ayudante para los bloques y los umbrales.
- AC6: Dado que cambio el orden de las pasadas de la comprobación de CI sin quitar ninguna, cuando ejecuto las pruebas, entonces siguen pasando; y si falta una pasada, entonces la prueba falla y nombra el tamaño de texto y los anchos que faltan.
- AC7: Dado que en uno de los anchos y tamaños de texto que CI mide para la barra sale el menú móvil en su lugar, cuando se ejecuta la comprobación, entonces falla y nombra el ancho y el tamaño de texto.
- AC8: Dado que cualquier pasada de la comprobación de CI, también la del 200 %, encuentra algo fuera de su sitio, cuando leo la línea del fallo, entonces dice la página, el ancho y el tamaño de texto.
