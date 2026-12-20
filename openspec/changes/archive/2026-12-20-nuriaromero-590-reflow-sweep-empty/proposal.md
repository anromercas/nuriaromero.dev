## Why

Story [NRD-590](https://nuriaromerodev.atlassian.net/browse/NRD-590). Since NRD-553 the reflow sweep runs inside the required `verify` check, but it can pass without measuring a real page: `--only /nope/` filters every page away and exits 0 with no output (`scripts/reflow-sweep.mjs:266`); the static server answers a missing file with 404 and the body `not found`, and the sweep measures that error body because it never reads the response status (`scripts/reflow-sweep.mjs:72-74`, `:311-324`); `--skip-parked` with only parked pages leaves zero rows and exits 0 (`scripts/reflow-sweep.mjs:267-273`). A typo or a missing page looks like a clean sweep.

## What Changes

- A page given with `--only` that is not in the build's sitemap (or the build's `/404.html`) is named on stderr and makes the sweep exit 2; the other requested pages are still measured and printed.
- A page given with `--only` without a trailing slash and without a file extension is read with the trailing slash (`/contacto` is `/contacto/`).
- Before measuring, the sweep reads the HTTP status of every page from its own static server; a page that does not answer 2xx is not measured, is named with its status and makes the sweep exit 2.
- A page whose load event does not fire within the sweep's wait (30 s) is not measured, is named with the width and makes the sweep exit 2; the run goes on with the next page instead of aborting.
- A run left with no page to measure says so and exits 2 without starting Chrome.
- Exit 2 wins over exit 1. With every requested page present and loading, stdout, stderr and the exit code are the same as before.
- Delta specs: `reflow-sweep` (MODIFIED exit-code requirement, ADDED requirement) and `ci-verify` (ADDED requirement).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `reflow-sweep`: the exit code covers a requested page that is missing, a page that does not load and an empty run.
- `ci-verify`: `verify` fails when the sweep did not measure every page it should.

## Impact

`scripts/lib/reflow-sweep.mjs` and `scripts/reflow-sweep.mjs` (layer `app`), and a new test file of this story, `tests/nrd-590-reflow-sweep-empty.test.js`. No dependency, no change to `package.json`, `.github/workflows/ci.yml` or the shared sweep test files. Not radical.

## Out of scope

- Changing the CI command `check:reflow:dist` or its widths (NRD-588 adds a pass).
- Measuring pages outside the sitemap, or changing `listPages`.
- Retrying a page that does not load.
- The trace report of team-harness.

## Acceptance criteria

- AC1: Dado un build sin la página /nope/, cuando ejecuto el barrido de reflujo solo para /nope/, entonces el barrido sale con el código de salida 2 y dice en una línea que /nope/ no está en el sitemap del build.
- AC2: Dado que pido varias páginas y una no está en el sitemap del build, cuando ejecuto el barrido, entonces mide y muestra las que sí están, también las que desbordan, y sale con el código de salida 2 nombrando la que falta, aunque alguna de las medidas desborde.
- AC3: Dado que pido solo páginas aparcadas y además pido saltar las aparcadas, cuando ejecuto el barrido, entonces sale con el código de salida 2 y dice que no ha quedado ninguna página que medir.
- AC4: Dado una página del sitemap que el servidor no entrega con éxito o que no termina de cargar dentro de la espera del barrido, cuando el barrido la visita, entonces no la da por medida, sale con el código de salida 2 y nombra la página y la respuesta recibida o que no ha cargado.
- AC5: Dado que pido solo páginas que existen y cargan, cuando ejecuto el barrido, entonces la salida y el código de salida son los mismos que antes del cambio.
- AC6: Dado que pido una página sin la barra final, como /contacto, cuando ejecuto el barrido, entonces mide /contacto/ igual que si la hubiera pedido con la barra.
- AC7: Dado la página de error del sitio, que el servidor entrega con éxito, cuando el barrido la visita, entonces la mide como cualquier otra página y no la da por fallida.
- AC8: Dado que leo la especificación del barrido y la de la comprobación de CI, cuando reviso los resultados del barrido, entonces dicen que una página que falta, una página que no carga o un barrido sin páginas que medir salen con el código 2.
- AC9: Dado que ejecuto en la rama de esta historia el informe de trazabilidad, cuando lo leo, entonces sus criterios y escenarios solo salen reclamados por pruebas escritas para esta historia.
