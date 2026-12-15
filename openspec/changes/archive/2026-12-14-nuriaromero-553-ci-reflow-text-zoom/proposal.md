## Why

[NRD-553](https://nuriaromerodev.atlassian.net/browse/NRD-553). The text-zoom tests read the source CSS with regular expressions (`tests/header-text-zoom.test.js:39`, `:115-122`, `tests/service-text-zoom.test.js:52-70`, `tests/recursos-template.test.js:103-183`): a rule the cascade overrides goes unnoticed, and the header needs (43.07rem and 45.07rem, `src/components/Header.astro:268-277`) are measured constants that go stale when copy, logo or spacing change. `scripts/reflow-sweep.mjs` measures the real layout in the installed Chrome, but it is not part of CI (`openspec/specs/reflow-sweep/spec.md:10`), it has no way to leave out the parked pages, so its exit code is 1 on every build (`scripts/reflow-sweep.mjs:214`), and its default 200 % sets the root to `200%`, ignoring the site's own 17 px root (`scripts/reflow-sweep.mjs:143`, `src/layouts/Layout.astro:104`). QA opened five reflow bugs in two weeks (NRD-501, NRD-502, NRD-510, NRD-511, NRD-543).

This story builds on the code of NRD-554 (option table `OPTIONS`, `fontPlan`, `measureScript(plan)` in `scripts/lib/reflow-sweep.mjs` and `scripts/reflow-sweep.mjs`): its implementation waits until NRD-554 is merged into `develop`.

## What Changes

- The parked pages of PRD section 5 ("Out of focus for now") get one source in code, `parkedRoutes` in `src/data/seo-intents.ts`; `scripts/lib/seo-inventory.mjs` reads it instead of its own `PARKED_EXTRA`, and a test pins it to the PRD list.
- The sweep gains `--skip-parked` (leaves `parkedRoutes` out of the run and says which pages it skipped), lists only rendered elements as offenders (the closed `#mobile-menu` drawer stops being named), names every overflow in a final summary on stderr, reports why Chrome failed to start when it exits early, and starts Chrome with `--no-sandbox` only when `CI=true`.
- New package script `check:reflow:dist`: one header pass at 320, 375, 768, 1024 and 1280 px with the browser text size at 200 % (`--font browser`: a 32 px browser default, a 34 px root on this site, the size a visitor with 200 % browser text sees) and `--skip-parked`.
- The required `verify` job runs `pnpm check:reflow:dist` as its last step, on the build of the same job, with a 5-minute step timeout; the job keeps its 15-minute timeout. Chrome comes from the GitHub `ubuntu-latest` runner image: nothing is installed.
- ADR 0011 gets an amendment for the new step and the runner's Chrome.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `reflow-sweep`: runs in CI through `check:reflow:dist`; `--skip-parked`; rendered offenders only; overflow summary; Chrome start-up reason and CI flags.
- `ci-verify`: `verify` runs the reflow check after the SEO checks and fails on a reflow regression of a non-parked page or of the header.

## Impact

- `src/data/seo-intents.ts`, `scripts/lib/seo-inventory.mjs`, `scripts/lib/reflow-sweep.mjs`, `scripts/reflow-sweep.mjs`, `package.json` (`scripts` only), `CLAUDE.md`, `tests/reflow-ci.test.js` (new), `tests/reflow-sweep.test.js` (app); `.github/workflows/ci.yml`, `tests/ci-workflow.test.js` (infra); `docs/adr/0011-ci-verify-workflow.md` (TL).
- No dependency, no new job, no secret; required check stays `verify`.
- Measured on a build of `develop` at `16986ce` (2026-12-14) with `--header --widths 320,375,768,1024,1280`, both `--font root` and `--font browser`: only the five parked pages overflow (at 320 and 375 px) and no header control leaves the window, so the new step starts green (AC3). A pass took about 10 s locally.
- No radical change: no runtime dependency, no new service, no layering change.

## Out of scope

- Measuring the header controls against the header pill (`--pill`, NRD-554) in CI.
- The open mobile-menu drawer (refinement of 2026-12-14).
- Removing or rewriting the existing source-CSS text-zoom tests (`tests/header-text-zoom.test.js`, `tests/service-text-zoom.test.js`, `tests/recursos-template.test.js`); they stay as fast local guards.
- Text sizes other than 200 % in CI (125-175 % stay QA options of NRD-554).
- Changing the sweep's defaults (`--font root`, default widths) for QA runs.
- Fixing the parked pages' overflow.

## Acceptance criteria

AC1: Dado un PR que hace que una página pública no aparcada ensanche la ventana a 320, 375, 768, 1024 o 1280 px con el texto al 200 %, cuando se ejecuta la comprobación de CI, entonces falla y nombra la página y el ancho.
AC2: Dado un PR que alarga la cabecera hasta que «Reservar» queda fuera de la ventana con el texto al 200 % a 320, 375, 768, 1024 o 1280 px, cuando se ejecuta la comprobación de CI, entonces falla y nombra el ancho, aunque las pruebas de fuente sigan en verde.
AC3: Dado un PR que no cambia el reflujo de ninguna página, cuando se ejecuta la comprobación de CI, entonces pasa.
AC4: Dado que el cambio está terminado, cuando se revisan las dependencias del proyecto, entonces no hay ninguna dependencia nueva.
AC5: Dado que una página aparcada desborda con el texto al 200 %, cuando se ejecuta la comprobación de CI, entonces no falla por esa página.
AC6: Dado que la comprobación de CI mide con el texto al 200 %, cuando se compara con un visitante que pone el texto de su navegador al 200 %, entonces el tamaño de texto medido es el mismo, contando el tamaño base propio del sitio.
AC7: Dado un PR cualquiera, cuando se ejecuta la comprobación de CI completa, entonces termina en 15 minutos como máximo y la medida del reflujo le añade 5 minutos como máximo.
AC8: Dado que Chrome no arranca en CI, cuando se ejecuta la comprobación, entonces falla con un mensaje que nombra el motivo del fallo de arranque y no la da por pasada.
