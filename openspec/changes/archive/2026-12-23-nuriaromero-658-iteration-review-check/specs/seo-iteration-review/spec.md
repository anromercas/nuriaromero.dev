## MODIFIED Requirements

### Requirement: Written iteration review routine per owner page

`docs/seo-audit/measurement-seo.md` SHALL hold a section `## Revisión de iteración`, in Spanish, that names every owner URL of `keywordOwners`, sets a cadence of every 2 to 4 weeks (the first not earlier than 28 days after the promotion that took the reviewed page change to production) and provides a record template per review (date, window, source and filters, observed data, pending, decision) reusing the existing annotation template. The section SHALL list the reasons admitted to keep a page and a table with the «Pendiente:» entries admitted for each measurement line; the tests SHALL read both from there.

#### Scenario: Cadence and template present

- **WHEN** a reviewer reads the section
- **THEN** it states the 2 to 4 week cadence, the 28-day rule after promotion, and a fenced template with the fields date, window, source and filters, observed data, `Pendiente:` and decision, without `Hueco:`

#### Scenario: Reasons and measurement table listed

- **WHEN** the tests read the routine
- **THEN** they find exactly the reasons «cambio en ventana», «cambio sin rastrear», «datos insuficientes», «sin empeorar» and «historia abierta», and a table that gives the admitted entries for "Citas en IA", "Search Console, 28 días", "Posiciones seguidas", "Contactos GA4" and "Reservas GA4"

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

## ADDED Requirements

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
