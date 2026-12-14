## Why

Story [NRD-540](https://nuriaromerodev.atlassian.net/browse/NRD-540) (M1, epic NRD-2, technical debt from the NRD-520 code review). Three LOW findings merged into one change: the "no promises" pattern of the queries contract (`scripts/lib/seo-local-queries-contract.mjs:16-17`) is copied by hand twice in `tests/seo-local-faq.test.js` (`:111-112`, `:171`); the word range `[1704, 1884]` of `/seo-local-sevilla/` is repeated between `tests/seo-local-queries-ac.test.js:11-18` and `scripts/lib/template-pages.mjs:18-19`; and the section reader of the contract (`:34-40`) stops at the first `</section>` (it would truncate `#precios` or the NAP block if they held a nested section) and, when the close is missing, reads to the end of `<main>`. A rule changed in one place can leave the other copy guarding an old value. The published page does not change.

## What Changes

- The section reader of `seoLocalQueryFailures` becomes depth-aware: it reads from the opening tag of `#precios` (or the section labelled `nap-title`) to its matching `</section>`, so a nested section is read whole and an enclosing container section is not read; a missing close makes check-seo-28 fail naming the section instead of reading what follows.
- `tests/seo-local-faq.test.js` imports `PROMISE` from the contract instead of its two hand-written copies; the Google Maps test keeps removing "nadie puede prometer la primera posición" before the scan.
- `tests/seo-local-queries-ac.test.js` stops pinning the literal range: it asserts the rule (two integers, `max - min === 180`) on the value read from `templatePages`.
- A new structural test `tests/seo-local-contract-source.test.js` fails if any test file copies the current range numbers or if the FAQ test re-types the promise pattern.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `seo-local-page`: ADDED two requirements, "check-seo-28 reads the pricing section and the NAP block whole" and "The /seo-local-sevilla/ guards read each rule from one source". No existing requirement is modified (keeps the delta independent of NRD-539, which also adds to this capability).

## Impact

- Code (layer `app`): `scripts/lib/seo-local-queries-contract.mjs` (`section` becomes `readSection`; callers in `pricingFailures`, `napFailures`), `tests/check-seo-28.test.js` (new tests appended at the end), `tests/seo-local-faq.test.js`, `tests/seo-local-queries-ac.test.js`, `tests/seo-local-contract-source.test.js` (new).
- `scripts/lib/template-pages.mjs`, `scripts/check-seo-17.mjs`, `scripts/check-seo-28.mjs`: unchanged.
- No page, copy, data, dependency or word-count change. Not radical.
- Ordering: depends on NRD-539, which merges first (same contract file, same test file, same living spec at archive); this branch rebases on `develop` after it.

## Out of scope

- The `positivePromise` pattern of check-seo-15 and the promise pattern of the GEO page (`seo-para-ia`): rules of other checks, not unified here.
- The second, NRD-520-specific pattern in the experto FAQ test (`tests/seo-local-faq.test.js:173-176`, "garantizamos", "primeras posiciones"...): it is not a copy of `PROMISE`.
- The `directAnswer` reader of `scripts/lib/page-contract.mjs` and every other check.
- Any change to the published page.

## Acceptance criteria

AC1: Dado que se cambia el rango de palabras de /seo-local-sevilla/ en la lista de páginas de plantilla, cuando se ejecutan las pruebas, entonces todas las comprobaciones de longitud de la página usan el valor nuevo sin editar ninguna otra copia.
AC2: Dado que se añade una expresión prohibida al patrón de promesas, cuando se ejecutan las pruebas, entonces la comprobación de preguntas frecuentes y la del contrato de consultas la rechazan las dos.
AC3: Dado que la sección de precios o el bloque NAP contienen una sección anidada, cuando se ejecutan las comprobaciones, entonces leen el texto completo de la sección exterior.
AC4: Dado el texto publicado hoy en /seo-local-sevilla/, cuando se ejecutan las pruebas y las comprobaciones SEO, entonces todas pasan y la página no cambia.
AC5: Dado que la sección de precios o el bloque NAP no tienen cierre, cuando se ejecutan las comprobaciones, entonces fallan en lugar de leer el texto que sigue a la sección.
AC6: Dado que la sección de precios o el bloque NAP están dentro de un contenedor de la página que también es una sección, cuando se ejecutan las comprobaciones, entonces leen solo la sección de precios o el bloque NAP y no el texto del resto del contenedor.
