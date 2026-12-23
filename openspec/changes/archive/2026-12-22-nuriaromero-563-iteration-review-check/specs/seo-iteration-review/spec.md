## ADDED Requirements

### Requirement: Each review keeps its window script output

Every section `## Línea base AAAA-MM-DD (revisión de iteración)` of `docs/seo-audit/measurement-seo.md` SHALL have the unedited output of `scripts/seo-review-window.mjs` for its window saved as `docs/seo-audit/iteration-review-AAAA-MM-DD.json`. The offline tests SHALL fail when the window, the last final day, the requested days or the returned days of the section differ from it.

#### Scenario: Returned days differ from the saved output

- **WHEN** a review states 27 returned days and its saved output has `daysReturned` 28, and the tests run without network access
- **THEN** they fail and report both numbers

### Requirement: Review page figures match the saved output

The offline tests SHALL fail, naming the page, when its review-window impressions, clicks, CTR (up to two decimals) or position (one decimal) differ from the saved output. A page without impressions there MUST read "sin impresiones"; a page that says "sin línea base ni captura" SHALL NOT be compared.

#### Scenario: A page figure differs from the saved output

- **WHEN** the impressions, clicks, CTR or position of a page in the review window is not the saved value rounded to the document's decimals
- **THEN** the tests fail and name the page, the metric and both values

#### Scenario: Page without impressions

- **WHEN** the saved output has no impressions for a page
- **THEN** the page passes only if its review window reads "sin impresiones", and a page that reads "sin impresiones" while the output has impressions fails by name

#### Scenario: Page without a capture in the review

- **WHEN** the Search Console line of a page says "sin línea base ni captura"
- **THEN** the page is not compared and causes no failure

#### Scenario: Figure corrected when the output is saved

- **WHEN** a figure of the 2026-12-14 review differs from the script output at the moment it is saved
- **THEN** the document holds the script's figure and a "Corrección AAAA-MM-DD" note under that page with the previous figure
- **AND** when no figure differs, the section says that the comparison changed no figure, with its date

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

Every measurement an iteration review leaves pending SHALL say in the document what will be measured, with which source and why it is pending. A review MUST NOT cite an identifier of a local action queue.

#### Scenario: Pending measurement readable from the repository

- **WHEN** a review has a pending measurement
- **THEN** its entry holds "Qué se medirá:", "Fuente:" and "Por qué está pendiente:", each with text
- **AND** the tests fail if an entry lacks one of them or the review cites an id such as `NRD-78-20261214-1`

#### Scenario: GA4 contacts are recorded, only AI citations stay pending

- **WHEN** the 2026-12-14 review is read
- **THEN** it gives 13 `contact_click` events from 3 users read on 2026-12-20, split as `/` 4, `/diseno-web-sevilla/` 3, `/sobre-mi/` 3, `/contacto/` 2 and `/seo-local-sevilla/` 1, and says bookings cannot be separated because GA4 has no contact method registered
- **AND** its only pending measurements are the citations in AI answers
