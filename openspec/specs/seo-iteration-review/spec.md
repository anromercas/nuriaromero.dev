# seo-iteration-review Specification

## Purpose

Defines what the SEO iteration review guarantees: rank tracking in `seo.rankTracking.keywords` follows the `keywordOwners` map in `src/data/seo-intents.ts`, and `docs/seo-audit/measurement-seo.md` carries the written per-page "Revisión de iteración" routine (cadence, record template, NRD-17 baseline comparison, and a closing decision with a control step). Both are protected by tests.

## Requirements

### Requirement: Rank tracking follows the keyword ownership map

Every term of `keywordOwners` in `src/data/seo-intents.ts` SHALL appear in `seo.rankTracking.keywords` of `.claude/harness.json` with the same `page` as its owner `url`. Tracked rows that are not owner terms (such as the navigational reference `tienda online sevilla`) are allowed.

#### Scenario: All owner terms tracked for their page

- **WHEN** `tests/rank-tracking-keywords.test.js` compares `keywordOwners` with `seo.rankTracking.keywords`
- **THEN** `untrackedOwners(keywordOwners, keywords)` returns an empty list

#### Scenario: Owner term missing or tracked for another page

- **WHEN** an owner term is absent from the tracked rows, or tracked with a different page
- **THEN** `untrackedOwners` returns that term with its owner `url` and the tracked page (or `null` when absent), and the test fails naming it

### Requirement: Written iteration review routine per owner page

`docs/seo-audit/measurement-seo.md` SHALL hold a section `## Revisión de iteración`, in Spanish, that names every owner URL of `keywordOwners`, sets the review cadence and provides a record template per review that reuses the existing annotation template. It SHALL list the reasons admitted to keep a page and the «Pendiente:» entries admitted for each measurement line; the tests SHALL read both from there.

#### Scenario: Cadence and template present

- **WHEN** a reviewer reads the section
- **THEN** it states a cadence of every 2 to 4 weeks, with the first review of a page not earlier than 28 days after the promotion that took its change to production, and a fenced template with the fields date, window, source and filters, observed data, `Pendiente:` and decision, without `Hueco:`

#### Scenario: Reasons and measurement table listed

- **WHEN** the tests read the routine
- **THEN** they find exactly the reasons «cambio en ventana», «cambio sin rastrear», «datos insuficientes», «sin empeorar» and «historia abierta», and a table that gives the admitted entries for "Citas en IA", "Search Console, 28 días", "Posiciones seguidas", "Contactos GA4" and "Reservas GA4"

### Requirement: Each owner page is compared with the NRD-17 baselines

For each owner page the routine SHALL compare with the NRD-17 baselines: Search Console impressions, clicks, CTR and average position in 28-day windows; the position of its keywords in `seo/ranks/history.jsonl`; GA4 booking clicks (`contact_click` with `contact_method=booking`); and AI citation presence measured with the same method as the AI citation baseline.

#### Scenario: Section names every owner page

- **WHEN** `tests/iteration-review-routine.test.js` extracts the text from `## Revisión de iteración` to the next H2
- **THEN** the section exists and contains every `keywordOwners` URL in backticks, `seo/ranks/history.jsonl`, `contact_click` and `contact_method=booking`
- **AND** the test fails on the document before this change

#### Scenario: No unsourced KPI figure

- **WHEN** the measurement document is scanned by `tests/register-metrics.test.js` and `check-seo-14`
- **THEN** the new section contains no KPI figure (clicks, impressions, position values) outside a dated baseline section, so both stay green

### Requirement: Every review closes with a decision and a control step

The routine SHALL require one decision per owner page: keep, adjust (a new or refined story in epic NRD-4 with its evidence) or escalate to the PO; it SHALL allow only observed, dated and sourced figures, mark gaps as gaps and never promise positions. It SHALL include a control step that checks `seo.rankTracking.keywords` still matches `keywordOwners` and, when a new page wins an owner keyword, proposes the change to the PO, the configuration being changed only by a story.

#### Scenario: Decision vocabulary and control step present

- **WHEN** `tests/iteration-review-routine.test.js` reads the section
- **THEN** it contains "mantener", "ajustar" and "escalar", and names `seo.rankTracking.keywords` and `keywordOwners`

### Requirement: Each review keeps its window script output

Every section `## Línea base AAAA-MM-DD (revisión de iteración)` of `docs/seo-audit/measurement-seo.md` SHALL have the unedited output of `scripts/seo-review-window.mjs` for its window saved as `docs/seo-audit/iteration-review-AAAA-MM-DD.json`. The offline tests SHALL fail when the window, the last final day, the requested days or the returned days of the section differ from it.

#### Scenario: Returned days differ from the saved output

- **WHEN** a review states 27 returned days and its saved output has `daysReturned` 28, and the tests run without network access
- **THEN** they fail and report both numbers

### Requirement: Review page figures match the saved output

The offline tests SHALL fail, naming the page, when its review-window impressions, clicks, CTR (up to two decimals) or position (one decimal) differ from the saved output. A page without impressions there MUST read "sin impresiones"; a page that says "sin línea base ni captura" and gives no review figures SHALL NOT be compared. When the line gives review figures, they SHALL be compared whatever else it says, and review figures that cannot be read whole SHALL fail as an unreadable line.

#### Scenario: A page figure differs from the saved output

- **WHEN** the impressions, clicks, CTR or position of a page in the review window is not the saved value rounded to the document's decimals
- **THEN** the tests fail and name the page, the metric and both values

#### Scenario: Page without impressions

- **WHEN** the saved output has no impressions for a page
- **THEN** the page passes only if its review window reads "sin impresiones", and a page that reads "sin impresiones" while the output has impressions fails by name

#### Scenario: Page without a capture in the review

- **WHEN** the Search Console line of a page says "sin línea base ni captura" and gives no review figures
- **THEN** the page is not compared and causes no failure

#### Scenario: Figure corrected when the output is saved

- **WHEN** a figure of the 2026-12-14 review differs from the script output at the moment it is saved
- **THEN** the document holds the script's figure and a "Corrección AAAA-MM-DD" note under that page with the previous figure
- **AND** when no figure differs, the section says that the comparison changed no figure, with its date

#### Scenario: Figures win over the expressions without figures

- **WHEN** the line gives the review figures and also says "revisión sin impresiones" or "sin línea base ni captura", and a figure differs from the saved output
- **THEN** the tests fail and name the page, the metric and both values

### Requirement: Review date follows the last cited promotion

A page kept with the reason "cambio en ventana" SHALL state a review date exactly 28 days after the latest promotion date cited in its "Promoción que mide la ventana" line, and the tests SHALL fail naming the page otherwise.

#### Scenario: Review date is not 28 days after the last promotion

- **WHEN** a kept page cites promotions of 2026-12-09 and 2026-12-10 and says "revisar a partir del 2027-01-06"
- **THEN** the tests fail, name the page and give 2027-01-07 as the expected date

#### Scenario: The local SEO price post uses its production date

- **WHEN** the 2026-12-14 review is read
- **THEN** the subsection of `/blog/precio-seo-local-sevilla/` cites the promotion of 2026-12-20 and the review date 2027-01-17
- **AND** the overall reading gives 2026-12-20 as the day the post was published

### Requirement: Pending measurements are described in the review

Every measurement an iteration review leaves pending SHALL say in the document what will be measured, with which source and why it is pending, in a «Pendiente:» entry. A page line that gives its measurement as pending SHALL have in the same review at least one of the entries that the routine's table admits for that line. A review MUST NOT use «Hueco:» nor cite an identifier of a local action queue.

#### Scenario: Pending measurement readable from the repository

- **WHEN** a review has a pending measurement
- **THEN** its entry holds "Qué se medirá:", "Fuente:" and "Por qué está pendiente:", each with text
- **AND** the tests fail if an entry lacks one of them or the review cites an id such as `NRD-78-20261214-1`

#### Scenario: GA4 contacts are recorded, only AI citations stay pending

- **WHEN** the 2026-12-14 review is read
- **THEN** it gives 13 `contact_click` events from 3 users read on 2026-12-20, split as `/` 4, `/diseno-web-sevilla/` 3, `/sobre-mi/` 3, `/contacto/` 2 and `/seo-local-sevilla/` 1, and says bookings cannot be separated because GA4 has no contact method registered
- **AND** its only pending measurements are the citations in AI answers

#### Scenario: A gap written as Hueco fails

- **WHEN** a review notes something unmeasured with «Hueco:», in a page or in the entries of the whole review
- **THEN** the tests fail and ask for a «Pendiente:» entry with what will be measured, the source and the reason

#### Scenario: Pending line without an admitted entry fails

- **WHEN** the line "Citas en IA" of a page reads "pendientes" and the review has neither the entry «citas en el AI Overview de Google» nor «citas en ChatGPT y Perplexity», or a line that is not in the table reads "pendiente"
- **THEN** the tests fail and name the page and the measurement
- **AND** one admitted entry of the row is enough to pass

### Requirement: Every page of a review has a decision the routine admits

The tests SHALL fail, naming the review and the page, when a page has no decision line or more than one, when its decision is not «mantener», «ajustar» or «escalar», and when «mantener» has no reason or one that is not in the routine's list. In the last two cases the message SHALL show the admitted reasons.

#### Scenario: Missing or unknown decision

- **WHEN** a page of a review has no decision line, or its decision reads "observar"
- **THEN** the tests fail and name the review date and the page

#### Scenario: Kept without an admitted reason

- **WHEN** a page reads "mantener" without a reason, or "mantener, motivo «prudencia»"
- **THEN** the tests fail, name the page and list the reasons read from the routine

#### Scenario: The 2026-12-14 review passes unchanged

- **WHEN** the tests run on the 2026-12-14 review
- **THEN** they pass and none of its figures, dates or decisions has changed

### Requirement: Every third-level heading of a review is a page

A review SHALL have at least one page, and each of its third-level headings SHALL be the address of a page in backticks, starting and ending with a slash. The tests SHALL fail otherwise.

#### Scenario: Review with no readable page

- **WHEN** a review has no third-level heading that can be read as a page
- **THEN** the tests fail and say that no page of that review was checked

#### Scenario: Unreadable heading

- **WHEN** a review has a heading such as `### /seo-local-sevilla/` without backticks, or `` ### `seo-local-sevilla` ``
- **THEN** the tests fail and name the review date and that heading
