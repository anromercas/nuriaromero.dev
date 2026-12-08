## MODIFIED Requirements

### Requirement: The FAQ uses only sourced questions and matches FAQPage

The home FAQ SHALL contain 6 to 8 questions taken from the eight sourced questions in NRD-164 and the two of the SEO report of 2026-12-07 (what the monthly fee includes; whether there is a separate setup or a minimum term), natural rewording allowed. Each answer SHALL give the direct answer in its first two sentences, and the FAQPage structured data SHALL list exactly the visible questions in the same order.

#### Scenario: FAQ equals FAQPage

- **WHEN** the template page check compares the visible FAQ with the FAQPage of the built home
- **THEN** both list the same questions in the same order and there are between 6 and 8

#### Scenario: Price questions use published plans

- **WHEN** a visible answer talks about what SEO costs
- **THEN** it states the published Plan Local and Local Pro monthly prices with VAT not included, taken from site data, and links to `/seo-local-sevilla/`, and no competitor rate is shown

#### Scenario: Honest answer about the best consultant

- **WHEN** the question about the best SEO consultant is included
- **THEN** the answer explains what to look at when choosing one and never claims that Nuria is the best

#### Scenario: Monthly fee question

- **WHEN** the home FAQ is read
- **THEN** it holds a question about what the monthly local SEO fee includes, whose answer has at most 30 words and links to `/seo-local-sevilla/` for the plan details

#### Scenario: Permanence answer shared with the local SEO page

- **WHEN** the home FAQ is read
- **THEN** it holds "¿Hay una puesta en marcha separada o una permanencia?" answered "No se cobra una puesta en marcha independiente. Los planes se facturan mes a mes y las condiciones publicadas no establecen una permanencia contractual."
- **AND** the entry is the same data object `/seo-local-sevilla/` shows, not a second hand-written copy

#### Scenario: Current and new questions

- **WHEN** the questions of the home FAQ are counted
- **THEN** there are exactly 8: the 6 published before this change and the 2 new ones

#### Scenario: New answers fit the home budget

- **WHEN** the built home is checked
- **THEN** its title and H1 are unchanged, its visible `<main>` has 900 to 1,100 words and at most 14 words containing "Sevilla", the two new answers contain no "Sevilla", and no FAQ answer promises positions or results

#### Scenario: No copy of the local SEO plans

- **WHEN** the new monthly fee answer is compared with the plan lists of `/seo-local-sevilla/` and the keyword registry is read
- **THEN** the answer contains none of the plans' list items verbatim, and "seo local sevilla" is still owned by `/seo-local-sevilla/`
