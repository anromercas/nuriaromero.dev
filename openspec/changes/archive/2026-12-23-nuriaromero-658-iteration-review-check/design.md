## Context

See proposal.md - Why. The checks live in `scripts/lib/iteration-review.mjs` (pure, NRD-563 D3): `pageParts` drops a heading it cannot read (lines 27-33), `pageFigures` tests the two expressions without figures before the figures (lines 71-72), `reviewDateProblems` skips any decision that is not the exact text (line 172) and `pendingProblems` reads only `- **Pendiente: ...**` bullets (line 200). The routine is `## Revisión de iteración` of `docs/seo-audit/measurement-seo.md`; its template still asks for `Hueco:` (line 260). Read on 2026-12-23: the 2026-12-14 review has 11 pages, all kept for «cambio en ventana», ten "Citas en IA" lines that start with "pendientes;", two `Pendiente:` entries and no `Hueco:`.

## Goals / Non-Goals

**Goals:** a text the checks do not recognise fails and says what to write; the lists have one source, the routine.

**Non-Goals:** judging a reason; checking that a page address exists; other sections of the document.

## Decisions

### D1 The routine is the source of both lists

`reviewRules(markdown)` reads, inside `## Revisión de iteración`, the bullets `- «<motivo>»: ...` of `### Cierre obligatorio` and the table headed `| Línea de la página | Entradas «Pendiente:» que valen |` of `### Registro por revisión`. A copy in the module was rejected: a new reason would need code. One test pins the five reasons and the five lines, so an unreadable list cannot pass as an empty one.

### D2 One table row per line, entries separated by ";"

"Search Console, 28 días" has a comma, so a comma cannot separate names. The row «Contactos GA4, Reservas GA4» of the story becomes two rows with the same entry; the content is the PO's. Entry names are compared without the final full stop, case or repeated spaces.

### D3 Decisions are read strictly, once per page

`decisionProblems` wants exactly one `- **Decisión:** ` line per page. Two lines are a problem: that is what a page swallowed by the previous one looks like (a `####` heading). The value starts with `mantener`, `ajustar` or `escalar` in lower case; `mantener` is followed by `, motivo «<motivo>»` with a listed reason. `reviewDateProblems` keeps its own text test, which is now safe because any other spelling fails here.

### D4 A third-level heading is a page or a problem

`pageProblems` takes every line that starts with exactly three `#` (with or without a space) and accepts only `` ### `/path/` ``, path `^\/(?:[a-z0-9-]+\/)*$`. No accepted heading means «no se ha comprobado ninguna página». `pageParts` uses the same expression, so what is checked and what is accepted cannot differ.

### D5 Figures first, and half-written figures are unreadable

`pageFigures` looks for `revisión N ...`, then for the review's own `ventana <from> a <to>, N ...`, and only then for the two expressions without figures. If the line has `revisión <digit>` or its own window followed by a digit but not the whole figures form, it returns `null` (unreadable line), so a partial figure next to «sin línea base ni captura» is not skipped.

### D6 A pending line is any bullet of a page with the word «pendiente»

`pendingLineProblems` reads the bullets of each page, except `Decisión`, `Promoción que mide la ventana` and `Corrección ...`, whose prose may use the word. In the rest, `\bpendientes?\b` anywhere counts, not only at the start: a false alarm asks for a rewording, a miss is the defect of this story. A bullet with the word and no `**<línea>:**` label is a problem too. `Hueco:` or `Huecos:` (with or without bold, any case) anywhere in the review is a problem; «Contactos y huecos de toda la revisión:» has text before the colon and is not one.

**Files** (all layer `app`; `docs/` is in its paths):

- modify `scripts/lib/iteration-review.mjs`: `reviewRules`, `pageProblems`, `decisionProblems`, `pendingLineProblems`; `pageParts`, `pageFigures`.
- modify `docs/seo-audit/measurement-seo.md`: only `### Registro por revisión` and `### Cierre obligatorio` of the routine.
- modify `tests/iteration-review-check.test.js`, `tests/iteration-review-routine.test.js`.

**Interfaces:**

```js
// Problem texts in Spanish, starting with the review date and, for a page, its URL, as today.
export function reviewRules(markdown): { reasons: string[], pending: Map<string, string[]> };
export function pageProblems(section): string[];                 // AC3, AC9
export function decisionProblems(section, rules): string[];      // AC1, AC2
export function pendingLineProblems(section, rules): string[];   // AC4, AC5
```

Examples: `2026-12-14 /a/: falta la decisión (mantener, ajustar o escalar)`; `2026-12-14 /a/: «mantener» sin un motivo admitido («prudencia»). Motivos admitidos: «cambio en ventana», ...`; `2026-12-14: no se ha comprobado ninguna página`; `2026-12-14: el título «### /a/» no es la dirección de una página`; `2026-12-14 /a/: «Citas en IA» está pendiente y la revisión no tiene ninguna de estas entradas «Pendiente:»: ...`; `2026-12-14: «Hueco:» no se comprueba; anótalo como «Pendiente:» con qué se medirá, la fuente y el motivo`.

**Document text** (Spanish):

- Template: `Hueco:` becomes `Pendiente: (qué se medirá, fuente y motivo)`.
- End of `### Registro por revisión`: «Cuando la línea de una página da su medición por pendiente, la revisión lleva al menos una de las entradas «Pendiente:» de su fila. `tests/iteration-review-check.test.js` lee esta tabla. «Hueco:» no se usa en las revisiones.» and the table:

| Línea de la página      | Entradas «Pendiente:» que valen                                 |
| ----------------------- | --------------------------------------------------------------- |
| Citas en IA             | citas en el AI Overview de Google; citas en ChatGPT y Perplexity |
| Search Console, 28 días | cifras de Search Console                                        |
| Posiciones seguidas     | posiciones seguidas                                             |
| Contactos GA4           | contactos de GA4                                                |
| Reservas GA4            | contactos de GA4                                                |

- End of `### Cierre obligatorio`: «Una página se mantiene solo por uno de estos motivos, escrito como «mantener, motivo «...»». Un motivo nuevo se añade primero aquí; `tests/iteration-review-check.test.js` lee esta lista:» and the five bullets with the PO's definitions:
  - `- «cambio en ventana»: la página cambió en producción hace menos de 28 días. Exige la fecha a 28 días.`
  - `- «cambio sin rastrear»: han pasado los 28 días, pero Google no ha vuelto a rastrear la página desde el cambio.`
  - `- «datos insuficientes»: las impresiones de la ventana no permiten decidir.`
  - `- «sin empeorar»: las cifras de la revisión igualan o mejoran las de la línea base.`
  - `- «historia abierta»: ya hay una historia sin terminar que cambia la página.`

**Data:** none.

**Test plan (TDD order):**

Task 1.1, `tests/iteration-review-routine.test.js`:

1. `NRD-658 AC7 SCseo-iteration-review-1 SCseo-iteration-review-2`: the fenced template has `Pendiente:` and no `Hueco:`; `reviewRules(doc)` gives exactly the five reasons and the five lines with their entries.

Task 1.2, `tests/iteration-review-check.test.js` (synthetic sections, then the real document):

2. `NRD-658 AC1 SCseo-iteration-review-12`: no decision, "observar", "Mantener" and two decision lines give one problem each with date and page; "ajustar ..." and "escalar ..." give none.
3. `NRD-658 AC2 SCseo-iteration-review-13`: "mantener", "mantener por prudencia" and "mantener, motivo «prudencia»" give one problem with the page and the five reasons; each of the five passes; «cambio en ventana» without a date still fails in `reviewDateProblems`.
4. `NRD-658 AC3 SCseo-iteration-review-15`: a section with no `###` gives «no se ha comprobado ninguna página».
5. `NRD-658 AC9 SCseo-iteration-review-16`: ``### /a/``, ``### `a/` ``, ``### `/a` ``, ``###`/a/` `` and `### Notas` each give a problem with the date and the heading; ``### `/` `` and ``### `/blog/x-1/` `` give none.
6. `NRD-658 AC8 SCseo-iteration-review-14`: for every review of the document, `pageProblems` and `decisionProblems` are empty.

Task 1.3, same file:

7. `NRD-658 AC6 SCseo-iteration-review-7`: figures plus either expression, before or after them, are compared (a wrong figure gives a problem, a right one none), in the `revisión` and `ventana` forms; `revisión 41 impresiones; sin línea base ni captura` is an unreadable line. `SCseo-iteration-review-5` and `-4`: without figures both expressions behave as today.
8. `NRD-658 AC4 SCseo-iteration-review-10`: `- **Hueco:** x`, `Hueco: x` and `- **Reservas GA4:** Hueco: x` give a problem that asks for «Pendiente:»; «Contactos y huecos de toda la revisión:» gives none.
9. `NRD-658 AC5 SCseo-iteration-review-11`: "Citas en IA: pendientes" passes with either entry and fails with none, naming page and line; a line not in the table, and a bullet without label, that say "pendiente" fail; the word in `Decisión` does not count.
10. `NRD-658 AC8 SCseo-iteration-review-14`: `pendingLineProblems` is empty for every review of the document.

Existing test to adapt: in `tests/iteration-review-check.test.js`, "A page kept for another reason is ignored" uses «otro»; it stays, because `reviewDateProblems` does not judge the reason. `tests/register-metrics.test.js`, `tests/first-iteration-review.test.js` and `pnpm check:seo-14:dist` stay green.

**Real-browser / e2e checks:** none. QA breaks a copy of the review in each of the ways of the criteria and reads the messages.

**ADRs relied on:** 0006 (node:test and TDD), 0008 (Spanish documents, English code).

## Risks / Trade-offs

- [The word «pendiente» in harmless prose of a measurement line fails] → intended (D6); the message names page and line.
- [A misspelt address that is well formed, `/seo-locl-sevilla/`, passes D4] → its figures fail against the saved output, and `tests/first-iteration-review.test.js` misses the owner page.
- [Someone edits the routine's list to pass] → visible in the PR; the pinned test of D1 fails until it is updated on purpose.
