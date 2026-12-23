## Why

Story [NRD-614](https://nuriaromerodev.atlassian.net/browse/NRD-614). The reflow sweep runs inside the required `verify` check, but only the wait for Chrome's debugging port and the wait for the load event have a deadline. A Chrome that hangs while listing its tabs, connecting or measuring leaves the check waiting until the CI step limit; an unanswered navigation can end the run with exit code 1 (the code for "there is an overflow") and without cleaning up; a late load event can count as the load of the next page; and no project test runs any of these paths.

## What Changes

- Each start attempt has one 20-second deadline for the debugging port, the tab list and the connection together. A missed deadline closes that Chrome, deletes its profile and tries again, up to 3 attempts; then the sweep exits 2 naming the step.
- When Chrome closes or stops answering, the sweep stops: it names the page and width it was at and the pages left unmeasured, prints the rows it already has, cleans up and exits 2. A slow page with Chrome still answering is named and the sweep goes on, as today.
- A load event counts only for the navigation that caused it.
- Every failure is written to stderr when it happens, once, instead of after the table. **Order change:** a requested page missing from the build is now named before the table and the overflow summary, not after them.
- At the end the sweep waits for Chrome to close, forces it if needed and retries the deletion of the temporary profile; if it still cannot, it warns with the path and keeps the table and the exit code.
- Project tests run the whole sweep against a fake Chrome with short deadlines, plus one run against the installed Chrome.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `reflow-sweep`: MODIFIED "The sweep fails when it did not measure every page it should" (it no longer promises to measure every other page when Chrome stops answering; failures are written as they happen); ADDED requirements for the stop, the load of each visit, the moment a failure is written, the start deadline and attempts, and the closing of Chrome with its profile.

## Impact

`scripts/reflow-sweep.mjs`, `scripts/lib/reflow-sweep.mjs`, one new test file, two new test helpers, and source-text assertions in `tests/nrd-590-reflow-sweep-empty.test.js` and `tests/reflow-chrome-start.test.js` (all layer `app`). No dependency, no change to `package.json`, `.github/workflows/ci.yml`, the site or the shared sweep test files. Not radical.

## Out of scope

- The 30-second load deadline per page, the CI command, its widths and its 5-minute step limit.
- Retrying a page that does not load, or restarting Chrome in the middle of a sweep.
- The copy of the Chrome launch code in `tests/helpers/chrome-page.mjs` (NRD-631), and the real-Chrome header and pill tests of NRD-587.
- The blank line printed when no row was measured (accepted in NRD-590).

## Acceptance criteria

- AC1: Dado un Chrome que no abre su puerto de depuración dentro de la espera, cuando el barrido lo arranca, entonces una prueba del proyecto comprueba que el barrido cierra ese Chrome, borra su perfil temporal y lo intenta otra vez, hasta 3 intentos en total, y que tras el tercero termina con el código 2 y nombra el paso que falló.
- AC2: Dado un Chrome que abre el puerto pero no responde a la lista de pestañas o a la conexión, cuando el barrido lo arranca, entonces lo trata como arranque fallido, con un único plazo de 20 segundos por intento para el puerto, la lista de pestañas y la conexión juntos, y no se queda esperando.
- AC3: Dado que algún fichero del perfil temporal sigue ocupado al terminar, cuando el barrido borra el perfil, entonces espera antes a que Chrome se cierre, lo fuerza si no lo hace y reintenta el borrado; si aun así no puede, avisa con la ruta del perfil y conserva la tabla y el código de salida de la medición.
- AC4: Dado que leo la especificación del barrido, cuando reviso el arranque de Chrome, entonces dice el plazo y el número de intentos, que el borrado del perfil se reintenta y en qué caso el barrido se detiene sin medir el resto.
- AC5: Dado un Chrome que arranca bien y unas páginas que cargan a tiempo, cuando ejecuto el barrido, entonces la salida y el código de salida son los mismos que antes del cambio.
- AC6: Dado un barrido con una página que carga, otra que agota el plazo de carga y otra pedida que no está en el build, cuando ejecuto las pruebas del proyecto, entonces una prueba que ejecuta el barrido comprueba que se imprime la fila de la que carga, que las otras dos salen nombradas con su causa y que el código de salida es 2, y esa prueba falla si el barrido deja de registrar la página que no carga.
- AC7: Dado una página cuya navegación no recibe respuesta de Chrome dentro del plazo de carga, cuando el barrido la visita, entonces se detiene sin visitar más páginas, la nombra con su ancho, nombra también las páginas que quedan sin medir, termina con el código 2 y no deja abierto Chrome ni su perfil temporal.
- AC8: Dado una página que agotó el plazo y cuyo aviso de carga llega tarde, cuando el barrido ya está en la visita siguiente, sea otra página o la misma a otro ancho, entonces ese aviso no cuenta como la carga de esa visita y su fila trae sus propias medidas.
- AC9: Dado un Chrome que se cierra o deja de contestar en cualquier paso posterior a la navegación, cuando el barrido está midiendo, entonces se detiene como en AC7, nombra la página y el ancho en los que estaba y termina con el código 2, nunca con el 1.
- AC10: Dado un barrido en el que una página falla, cuando ocurre el fallo, entonces su causa se escribe en ese momento, de modo que sigue a la vista aunque CI corte el paso antes de terminar.
