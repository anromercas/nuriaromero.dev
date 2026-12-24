# new-tab-links Specification

## Purpose
Defines what every link that opens a new tab says to a screen reader, without changing what the visitor sees, and the check that keeps new links consistent.

## Requirements

### Requirement: Links that open a new tab say so in their accessible name

On every built page, parked pages included, the accessible name of each link that opens a new tab SHALL end with «(se abre en una pestaña nueva)» and SHALL contain the text the link shows at that width.

#### Scenario: Booking buttons at each width

- **WHEN** Chrome computes the name of every visible booking button at 320, 369, 370 and 1280 px, the header button and the one of the open mobile menu included
- **THEN** each name contains the text the button shows at that width and ends with «(se abre en una pestaña nueva)»

#### Scenario: Other links that open a new tab

- **WHEN** Chrome computes the names of the WhatsApp button, the LinkedIn, GitHub, Google Maps, Google reviews and AEPD links and the «Preview» links of the old project cards
- **THEN** each name ends with «(se abre en una pestaña nueva)»

#### Scenario: The WhatsApp button says its name once

- **WHEN** Chrome computes the name and the description of the WhatsApp button
- **THEN** the name is «Escríbeme por WhatsApp (se abre en una pestaña nueva)» and the description is empty
- **AND** the button still shows the tooltip «Escríbeme por WhatsApp» over its whole round surface, and the corners outside the circle neither show it nor open WhatsApp

### Requirement: A link without the notice fails the tests

The test suite SHALL check every link that opens a new tab on every built page, rendered or hidden when the page loads, and MUST fail when a name does not end with the notice, naming the page and the target of the link.

#### Scenario: Every built page passes

- **WHEN** the suite runs on a complete build, parked pages, the 404 page and the client reports included
- **THEN** it reads the name of every link that opens a new tab and finds none without the notice

#### Scenario: A link that loses the notice is reported

- **WHEN** the notice is removed from one link of a built page
- **THEN** the same check reports that page and the target of that link

### Requirement: The notice changes nothing the visitor sees

The notice SHALL NOT change the visible text, the size or the target of a link, and SHALL NOT add words to the page text that the word budgets count. The limits and the exclusions of the word budgets MUST stay as they were.

#### Scenario: Links look the same

- **WHEN** the links are compared with and without the notice at 320, 375 and 1280 px
- **THEN** their visible text, width, height and target are the same

#### Scenario: Word budgets hold

- **WHEN** `check-seo-17` runs on the build
- **THEN** it passes with the limits of `scripts/lib/template-pages.mjs` unchanged and no new excluded element
