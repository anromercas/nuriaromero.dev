## Why

Story [NRD-658](https://nuriaromerodev.atlassian.net/browse/NRD-658). NRD-563 checks every iteration review with exact texts, and a text it does not recognise is skipped in silence: a decision written another way loses its 28-day check, a gap written as «Hueco:» is not read, «revisión sin impresiones» wins over the figures of the same line, and a page with a misspelt heading disappears. The next review is hand-written and its first pages can be reviewed from 2027-01-05.

## What Changes

- Every page of a review needs a decision (mantener, ajustar or escalar), and «mantener» needs one of the reasons listed in the routine.
- A review with no readable page, or with a third-level heading that is not a page address, fails.
- «Hueco:» fails in a review; a measurement given as pending needs a «Pendiente:» entry that the routine admits for it.
- The figures of the Search Console line always win over «revisión sin impresiones» and «sin línea base ni captura».
- The routine lists the five reasons and the table of measurements and entries, and its template asks for «Pendiente:». The tests read both lists from the routine.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `seo-iteration-review`: MODIFIED the written routine, the page figures and the pending measurements; ADDED the decision and the page headings.

## Impact

Layer `app` only: `scripts/lib/iteration-review.mjs`, `tests/iteration-review-check.test.js`, `tests/iteration-review-routine.test.js` and the routine section of `docs/seo-audit/measurement-seo.md`. No page, dependency, configuration or CI change. Not radical.

## Out of scope

- Judging whether the reason of an «N/D» or of a «mantener» is good: the PR reviewer does.
- The figures, dates and decisions of the 2026-12-14 review, which do not change.
- The tests that pin closed facts of the 2026-12-14 review (rejected finding of the PO).
- «Hueco» in other sections of the document.

## Acceptance criteria

- AC1: Dado que una página de una revisión no tiene decisión, o su decisión no es mantener, ajustar o escalar, cuando se ejecutan las pruebas, entonces fallan y nombran la revisión y la página.
- AC2: Dado que una página se mantiene sin motivo, o con un motivo que no está en la lista de motivos admitidos de la rutina, cuando se ejecutan las pruebas, entonces fallan, nombran la página y muestran los motivos admitidos; «cambio en ventana» está en esa lista y sigue exigiendo la fecha a 28 días.
- AC3: Dado que una revisión no tiene ninguna página que se pueda leer, cuando se ejecutan las pruebas, entonces fallan y dicen que no se ha comprobado ninguna página.
- AC4: Dado que una revisión anota algo sin medir con «Hueco:», cuando se ejecutan las pruebas, entonces fallan y piden anotarlo como «Pendiente:» con qué se medirá, la fuente y el motivo.
- AC5: Dado que la línea de una página da una medición por pendiente y la revisión no tiene ninguna de las entradas «Pendiente:» que la tabla de la rutina admite para esa medición, o la medición no está en la tabla, cuando se ejecutan las pruebas, entonces fallan y nombran la página y la medición.
- AC6: Dado que la línea de Search Console de una página trae las cifras de la revisión y además la expresión «revisión sin impresiones» o «sin línea base ni captura», cuando se ejecutan las pruebas, entonces se comparan las cifras con la salida guardada.
- AC7: Dado que voy a preparar una revisión nueva, cuando leo la rutina de la revisión de iteración, entonces la plantilla pide «Pendiente:» en lugar de «Hueco:» y la rutina enumera los cinco motivos admitidos para mantener una página y la tabla de mediciones y entradas «Pendiente:».
- AC8: Dado que la revisión del 2026-12-14 ya es correcta, cuando se ejecutan las pruebas, entonces pasa sin cambiar ninguna de sus cifras, fechas ni decisiones.
- AC9: Dado que una revisión tiene un apartado de tercer nivel cuyo título no se puede leer como la dirección de una página, cuando se ejecutan las pruebas, entonces fallan y nombran la revisión y ese título.
