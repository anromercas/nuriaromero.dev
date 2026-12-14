## Why

Story [NRD-554](https://nuriaromerodev.atlassian.net/browse/NRD-554): the QA reflow sweep (`scripts/reflow-sweep.mjs`) only measures text at 200 %, cannot tell when a header control leaves the header pill while it is still inside the window (NRD-543 design, `scripts/reflow-sweep.mjs:160`), and treats `--help` as an unknown flag (NRD-542 QA). QA of the header between 125 % and 200 % text is measured by hand today.

## What Changes

- `--help` and `-h` print the usage with every option to stdout and exit 0, before reading the build or starting Chrome. The usage line of a usage error and the help come from one option table in `scripts/lib/reflow-sweep.mjs`.
- New `--text 125|150|175|200` (default 200): the sweep measures with the text at that size, the size a visitor sees with that browser text enlargement, counting the site's own root size (`html { font-size: 106.25% }`). The default 200 % keeps today's exact method so every run without the new options gives the same result.
- New `--pill` (only with `--header`): each rendered header control (logo, links, buttons) is also measured against the header pill (`header nav`); a control that leaves it marks the row and is named. The «Servicios» dropdown panel and its links are excluded on purpose.
- The header sweep without `--pill`, and every sweep without `--text`, print and return exactly what they did before.

## Capabilities

### New Capabilities

- none

### Modified Capabilities

- `reflow-sweep`: the page and header requirements and `--font` follow the `--text` size; new requirements for `--text`, `--pill` and `--help`.

## Impact

- `scripts/lib/reflow-sweep.mjs`, `scripts/reflow-sweep.mjs`, `tests/reflow-sweep-options.test.js` (new), `tests/reflow-sweep.test.js` (two default-shape assertions gain the new fields).
- QA tool only: not run in CI, no site page, copy, data, SEO or dependency change. No radical change.

## Out of scope

- How the 200 % size is measured in CI, and any CI use of the sweep or of `--pill` (NRD-553).
- Changing the legacy 200 % root method (`html { font-size: 200% }`, which ignores the site root of 17 px).
- Any change to the header itself (`src/components/Header.astro`).
- Renaming the test ids of other stories in `tests/reflow-sweep.test.js` (NRD-562).

## Acceptance criteria

AC1: Dado que ejecuto el barrido con la opción de ayuda o con su forma corta, cuando termina, entonces veo en la salida normal el uso con todas sus opciones, termina sin error y no necesita una build ni Chrome.
AC2: Dado que ejecuto el barrido de cabecera con el texto al 125, 150 o 175 %, cuando termina, entonces informa por cada ancho si los controles caben en la ventana, igual que hoy al 200 %.
AC3: Dado que activo la comprobación de la píldora y un control de la cabecera sobresale de la píldora aunque siga dentro de la ventana, cuando ejecuto el barrido de cabecera, entonces la fila de ese ancho sale marcada y nombra el control.
AC4: Dado que ejecuto el barrido sin las opciones nuevas, incluido el barrido de cabecera sin la comprobación de la píldora, cuando termina, entonces el resultado es el mismo que antes del cambio.
AC5: Dado que el desplegable «Servicios» está abierto y su panel queda por debajo de la píldora, cuando ejecuto el barrido de cabecera con la comprobación de la píldora, entonces esa fila no sale marcada por el panel ni por sus enlaces.
AC6: Dado que ejecuto el barrido de cabecera con la comprobación de la píldora a 320 o 375 px, cuando termina, entonces comprueba los controles que la píldora muestra a ese ancho (logo, «Reservar» y botón de menú) y marca el que sobresalga.
AC7: Dado que ejecuto el barrido con el texto al 125, 150 o 175 %, cuando mide, entonces el texto tiene el tamaño que vería un visitante con esa ampliación de texto en su navegador, contando el tamaño base propio del sitio.
