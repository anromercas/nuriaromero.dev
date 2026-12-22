## Why

Story [NRD-563](https://nuriaromerodev.atlassian.net/browse/NRD-563). The iteration review of 2026-12-14 feeds the page stories, but the repository cannot prove its data: `tests/first-iteration-review.test.js` accepts any number of returned days from 1 to 28 and never reads the per-page figures, the review cites two queue ids that exist only in an unversioned local file (and the test requires one of them), and it still reports as a gap the GA4 reading done on 2026-12-20. It has to be fixed before the review of 2027-01-17.

## What Changes

- The output of `scripts/seo-review-window.mjs` for the review window 2026-11-14 to 2026-12-11 is saved in the repository as `docs/seo-audit/iteration-review-2026-12-14.json`.
- Offline tests compare every iteration review with its saved output (window, returned days, impressions, clicks, CTR and position per page) and name the page that differs.
- The tests check that a page kept because of a change inside the window is reviewed 28 days after the last promotion it cites.
- The review describes each pending measurement (what, source, why) and drops the local queue ids; the GA4 contact reading of 2026-12-20 replaces its gap, so only the citations in AI answers stay pending.
- The written routine says how to save the output of a review.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `seo-iteration-review`: ADDED requirements for the saved output, the review date and the pending measurements. No existing requirement changes.

## Impact

Layer `app` only: a new pure module `scripts/lib/iteration-review.mjs`, `docs/seo-audit/measurement-seo.md`, one saved JSON file and the tests. No page, dependency, configuration or CI change. `scripts/seo-review-window.mjs` is not edited. Not radical.

## Out of scope

- Registering `contact_method` as a GA4 dimension (provider setting, owner's decision).
- Measuring the citations in AI answers.
- Checking the baseline, the previous window or the per-query figures: the script output does not hold them.
- Changing any page decision of the review, or making a new review.
- The section "Pendientes de la usuaria" and the older baselines.

## Acceptance criteria

- AC1: Dado que la revisión de iteración indica la ventana del 2026-11-14 al 2026-12-11, cuando se ejecutan las pruebas sin conexión, entonces fallan si el número de días no es exactamente el de la salida del script de ventana guardada en el repositorio para esa revisión.
- AC2: Dado que las impresiones, los clics, el CTR o la posición de una página en la ventana de revisión no coinciden con esa salida guardada, redondeada a los decimales que usa el documento, cuando se ejecutan las pruebas, entonces fallan y nombran la página; una página sin impresiones se compara como «sin impresiones» y una sin captura en la revisión no se compara.
- AC3: Dado que la revisión cita una medición pendiente, cuando la leo desde el repositorio, entonces veo qué se medirá, con qué fuente y por qué está pendiente, sin necesitar un identificador que solo existe en una cola local.
- AC4: Dado que /blog/precio-seo-local-sevilla/ ya está en producción, cuando leo su apartado y la lectura de conjunto de la revisión, entonces la fecha de promoción es la del día en que llegó a producción y la de revisión es 28 días posterior.
- AC5: Dado que la lectura de contactos en GA4 se hizo el 2026-12-20, cuando leo la revisión, entonces trae los 13 eventos de contacto de 3 usuarios de esa ventana repartidos por página, avisa de que no se pueden separar las reservas y solo deja pendientes las citas en respuestas de IA.
- AC6: Dado una página que se mantiene por «cambio en ventana», cuando se ejecutan las pruebas, entonces fallan y nombran la página si su fecha de revisión no es 28 días posterior a la última promoción que cita.
- AC7: Dado que una cifra del documento no coincide con la salida del script al guardarla, cuando se entrega el cambio, entonces el documento lleva la cifra del script y una nota con la anterior y la fecha de la corrección.
