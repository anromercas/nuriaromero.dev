## Context

See proposal.md - Why. The review is the section `## Línea base 2026-12-14 (revisión de iteración)` of `docs/seo-audit/measurement-seo.md` (lines 275-397): a window line, global gaps and one `###` subsection per owner page. `scripts/seo-review-window.mjs --today D` takes the last final day up to D as the end of the window, needs Search Console and prints JSON. CI has no such access.

Evidence gathered for this design on 2026-12-22:

- `--today 2026-12-14` now returns the window 2026-11-17 to 2026-12-14; `--today 2026-12-11` returns 2026-11-14 to 2026-12-11 with 28 days, so the script pins the window without any change.
- All ten captured pages of the review match that second output, so no correction is expected (AC7).
- The post `/blog/precio-seo-local-sevilla/` was still `draft: true` in the promotion of 2026-12-14 (307114d) and is published in the one of 2026-12-20 (551c7f6, PR 299), so its dates are right (AC4).

## Goals / Non-Goals

**Goals:**

- Any wrong figure, day count or review date in an iteration review fails an offline test that names the page.
- The review can be read without the local queue.

**Non-Goals:**

- Checking figures the script does not return (baseline, previous window, per query).
- Changing the script, the decisions or the pages.

## Decisions

### D1 The script output is saved verbatim next to the document, one file per review

`docs/seo-audit/iteration-review-<review date>.json` holds the stdout of the script, never edited by hand. The tests find it from the date in the heading, so the next review only adds its own file. A Markdown copy or a hand-made table was rejected: it would be a second thing to trust.

### D2 The window is pinned with `--today <last day of the window>`

`node scripts/seo-review-window.mjs --today 2026-12-11` gives the review window (see Context). A new `--from/--to` option was rejected: it adds code for something the script already does. The command is written in the review and in the routine.

### D3 The comparison is a pure module, tested on broken inputs and on the real document

`scripts/lib/iteration-review.mjs` takes text and data and returns a list of problems, as `scripts/lib/register-metrics.mjs` does. Unit tests feed it wrong figures to prove it fails and names the page; one test runs it on every review section of the real document and expects an empty list. Asserting only on the real document was rejected: it would never show that a wrong figure fails.

### D4 The document's wording is the contract; an unreadable line is a failure

On the line `- **Search Console, 28 días:**` the review figures are `revisión N impresiones, N clics, CTR x %, posición y` or, for pages without a baseline, `ventana <from> a <to>, N impresiones, ...` with the review's own window. `revisión sin impresiones` is the no-impressions form and `sin línea base ni captura` the uncaptured one, checked in that order. Anything else is a problem naming the page, so a rewording cannot silently skip the check. The singulars `clic` and `impresión` are accepted.

### D5 Expected figures are formatted once and compared as text

CTR is written with up to two decimals (`4,88`, `0`) and position always with one (`16,0`), with a decimal comma. Comparing text stops a figure with fewer decimals from passing as a looser rounding. Position is rounded from the saved two-decimal value with integers (`Math.round(Math.round(p * 100) / 10) / 10`), because `toFixed` on values such as 14.15 depends on their binary form.

### D6 The review date uses the latest date of the promotion line

Some lines cite an earlier promotion too (`/seo-local-sevilla/`), so the rule takes the maximum date of `- **Promoción que mide la ventana:**` plus 28 days, in UTC, and compares it with the date after `revisar a partir del`. A page kept for that reason with no promotion date or no review date is also a problem.

### D7 Pending measurements are global entries with three fixed labels

A pending measurement is a bullet `- **Pendiente: <name>.**` with `Qué se medirá:`, `Fuente:` and `Por qué está pendiente:`. Page subsections point to those entries instead of repeating them ten times. Ids of the local queue (`<KEY>-<yyyymmdd>-<n>`) are forbidden in every review section.

### D8 The tests of this story live in their own file

`tests/iteration-review-check.test.js` holds this story's ids. In `tests/first-iteration-review.test.js` only the two superseded assertions go: the 1 to 28 range and the GA4 test that requires the local id (its ban on the word "credenciales" moves to the new file). The rest of that file stays.

**Files** (all layer `app`):

- create `scripts/lib/iteration-review.mjs`: the pure module (D3-D7).
- create `tests/iteration-review-check.test.js`.
- create `docs/seo-audit/iteration-review-2026-12-14.json`: script output (D1, D2).
- modify `docs/seo-audit/measurement-seo.md`: the 2026-12-14 review and `### Registro por revisión` of the routine.
- modify `tests/first-iteration-review.test.js`: remove the two superseded assertions (D8).

**Interfaces:**

```js
// scripts/lib/iteration-review.mjs - no I/O; every *Problems function returns string[] (empty = fine)
export function reviewSections(markdown): { date: string, body: string }[];
export function pageParts(body): { url: string, text: string }[]; // "### `<url>`" subsections
export function reviewWindow(body): { from, to, lastFinalDay, requestedDays, daysReturned } | null;
export function pageFigures(text, window):
  | { kind: "figures", impressions: string, clicks: string, ctr: string, position: string }
  | { kind: "none" } | { kind: "uncaptured" } | null;
export function expectedFigures(page): same "figures" shape, or { kind: "none" } when page is undefined or has 0 impressions;
export function outputProblems(section, output): string[];     // window, days and pages (AC1, AC2)
export function reviewDateProblems(section): string[];         // AC6
export function pendingProblems(section): string[];            // AC3
```

Problem texts are in Spanish and start with the review date and, for a page, its URL, for example `2026-12-14 /seo-local-sevilla/: impresiones 514 en el documento, 515 en la salida guardada`.

**Document text** (Spanish, in the 2026-12-14 section; `<hoy>` is the day the output is saved):

- After the window line: ``**Contraste con la salida guardada (<hoy>):** `docs/seo-audit/iteration-review-2026-12-14.json`, generada con `node scripts/seo-review-window.mjs --today 2026-12-11`; ninguna cifra cambia.`` If a figure differs, end with `cifras corregidas en su página.` and add under each page `- **Corrección <hoy>:** <métrica> <cifra del script>; antes, <cifra anterior>.`
- Heading `**Huecos de toda la revisión:**` becomes `**Contactos y huecos de toda la revisión:**`, with three bullets:
  - ``- **Contactos de GA4** (`contact_click`, propiedad `554924129`, informe Eventos, ventana 2026-11-14 a 2026-12-11, leída el 2026-12-20): 13 eventos de 3 usuarios: `/` 4, `/diseno-web-sevilla/` 3, `/sobre-mi/` 3, `/contacto/` 2 y `/seo-local-sevilla/` 1; ninguno en las demás páginas propietarias. El método de contacto (`contact_method`) no está registrado en GA4, así que no se pueden separar las reservas del teléfono ni del correo. Doce de los eventos son del 2026-11-15 y uno del 2026-11-19: la muestra no sirve para comparar páginas. Línea base de NRD-17: N/D (evento sin ventana en producción el 2026-11-15).``
  - ``- **Pendiente: citas en el AI Overview de Google.** Qué se medirá: si el AI Overview de cada palabra clave propietaria cita a nuriaromero.dev. Fuente: DataForSEO, `serp_organic_live_advanced`, Sevilla, móvil, como en «Línea base 2026-11-15 (citación en IA)». Por qué está pendiente: son llamadas de pago sin presupuesto aprobado fuera de las ejecuciones programadas de SEO y de rangos. No se estima. En la última lectura, la de esa línea base, nuriaromero.dev no aparece en ninguna de las 12 consultas.``
  - `- **Pendiente: citas en ChatGPT y Perplexity.** Qué se medirá: si sus respuestas a los prompts de «Línea base 2026-11-15 (citación en IA)» citan a nuriaromero.dev. Fuente: lectura manual en las dos herramientas. Por qué está pendiente: necesita una sesión atendida de la dueña. No se estima.`
- In the ten captured pages, `**Reservas GA4:** Hueco...` becomes `**Contactos GA4:**` with `4 eventos de 1 usuario` (`/`), `3 eventos de 1 usuario` (`/diseno-web-sevilla/`), `1 evento de 1 usuario` (`/seo-local-sevilla/`) or `ningún evento` (the other seven), then `en la ventana; no se pueden separar las reservas.` The post published on 2026-12-20 keeps its N/D.
- In the same ten pages, `**Citas en IA:**` becomes `pendientes; qué se medirá, la fuente y el motivo están en «Contactos y huecos de toda la revisión».`
- `/diseno-web-sevilla/`, decision line, from "NRD-521 la sitúa" on: `NRD-521 la sitúa desde el 2026-11-21. Antes de proponer una historia de cambio, esa revisión comprueba en Search Console si Google ha rastreado la página después del 2026-12-10 (inspección de URL; el último rastreo conocido es del 2026-11-19, anterior al cambio) y las impresiones de la semana 2026-12-11 a 2026-12-17, sin datos finales al cerrar esta revisión; si sigue sin impresiones, decide el PO.`
- `/blog/precio-seo-local-sevilla/` and the overall reading: no change (AC4).
- Routine, `### Registro por revisión`, new last paragraph: ``Cada revisión guarda la salida de `node scripts/seo-review-window.mjs --today <último día de la ventana>`, sin editarla, en `docs/seo-audit/iteration-review-AAAA-MM-DD.json`, con la fecha de la revisión. `tests/iteration-review-check.test.js` compara las cifras con ese fichero. Lo que quede por medir se anota como «Pendiente», con qué se medirá, la fuente y el motivo.``

**Data:** one new versioned JSON file with aggregated page totals (no personal data). No schema, settings or migration.

**Test plan (TDD order)** - all in `tests/iteration-review-check.test.js`, no network and no launcher:

Task 1.1 (pure module, RED first; a small Markdown section and output built in the test):

1. `NRD-563 AC1 SCseo-iteration-review-1`: 27 days against `daysReturned` 28 gives one problem with both numbers; a different window or last final day is a problem; equal values give none.
2. `NRD-563 AC2 SCseo-iteration-review-2`: changing impressions, clicks, CTR or position, one at a time, gives a problem with the page, the metric and both values, for the `revisión` and the `ventana` forms; `16.02` matches `16,0`, `14.15` matches `14,2`, CTR `4.88` matches `4,88` and not `4,9`; an unreadable line names the page.
3. `NRD-563 AC2 SCseo-iteration-review-3`: a page absent from the output, or with 0 impressions, passes with "sin impresiones" and fails with figures; "sin impresiones" against 35 impressions fails.
4. `NRD-563 AC2 SCseo-iteration-review-4`: "sin línea base ni captura" gives no problem.
5. `NRD-563 AC6 SCseo-iteration-review-6`: promotions 2026-12-09 and 2026-12-10 with review date 2027-01-06 give a problem with the page and 2027-01-07; 2027-01-07 gives none; a missing date is a problem; a page kept for another reason is ignored.
6. `NRD-563 AC3 SCseo-iteration-review-8`: a pending entry without one of the three labels, or with an empty one, is a problem; so is `NRD-78-20261214-1`.

Task 1.2 (real document, RED first):

7. `NRD-563 AC1 AC2 SCseo-iteration-review-1 SCseo-iteration-review-2`: every review section has its saved JSON and `outputProblems` is empty; the 2026-12-14 output has the window 2026-11-14 to 2026-12-11.
8. `NRD-563 AC3 AC6 SCseo-iteration-review-6 SCseo-iteration-review-8`: `reviewDateProblems` and `pendingProblems` are empty for every review section.
9. `NRD-563 AC5 SCseo-iteration-review-9`: the contacts bullet has the 13 events, 3 users, reading date, five page counts (which add up to 13) and the booking warning; the page lines agree with it; the `Pendiente:` entries are exactly the two citation ones; no "credenciales".
10. `NRD-563 AC4 SCseo-iteration-review-7`: the post cites 2026-12-20 and 2027-01-17, and the overall reading says it was published on 2026-12-20 (passes before the change: a guard, no RED).
11. `NRD-563 AC7 SCseo-iteration-review-5`: the comparison line has a date and either "ninguna cifra cambia" with no correction note, or at least one `Corrección AAAA-MM-DD` note with "antes,".

Then `tests/register-metrics.test.js`, `tests/iteration-review-routine.test.js`, `tests/first-iteration-review.test.js` and `pnpm check:seo-14:dist` stay green.

**Real-browser / e2e checks:** none (documents, a script module and tests). QA changes one figure and one review date in a copy of the document and checks that the tests fail naming the page.

**ADRs relied on:** 0006 (node:test and TDD), 0008 (Spanish documents, English code).

## Risks / Trade-offs

- [Search Console may restate a figure between this design and the saving] → D1 keeps the script's figure and the correction note records the previous one (AC7).
- [The launcher fails in an unattended run] → nothing is saved or typed by hand; the developer stops task 1.2 and asks with `needs-tech-answer`.
- [The next review must follow the wording of D4] → the failure names the page and the routine says what to save.
