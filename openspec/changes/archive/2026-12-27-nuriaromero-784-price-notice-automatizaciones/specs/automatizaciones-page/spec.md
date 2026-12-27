## ADDED Requirements

### Requirement: The price card says which costs are not included

The price card SHALL show, after the published note and before the booking button, the text "No incluye lo que cobren WhatsApp o las herramientas por su uso. Te digo cuánto sería antes de empezar.", word for word. The text MUST be visible without opening anything.

#### Scenario: Approved text next to the price

- **WHEN** the price card of the built `/automatizaciones/` is read
- **THEN** its note is "Precio por automatización; los packs tienen descuento." followed by the approved text, between the list of what is included and the booking button

#### Scenario: Notice readable at every width

- **WHEN** the page is opened at 320, 375 and 1280 px
- **THEN** the whole notice is visible inside the price card, outside any collapsible block, and the page has no horizontal scroll

#### Scenario: Price and search texts unchanged

- **WHEN** the built page is read
- **THEN** the card price and the Service offer are still 149 €, and the title and the meta description are the ones published before the notice

#### Scenario: Notice removed by mistake

- **WHEN** the notice is missing from the price card, altered or placed outside it, and the tests run
- **THEN** a test fails

## MODIFIED Requirements

### Requirement: The page stays within its text budget

The visible words in the page `<main>` SHALL be between 700 and 900, measured with the same method as the current figure. With the Google rating visible and the link to the WhatsApp automation post present, they MUST NOT exceed 890.

#### Scenario: Word budget

- **WHEN** the template page check measures the built page
- **THEN** the visible word count of `<main>` is at least 700 and at most 900

#### Scenario: Budget with the rating and the post link

- **WHEN** the page is built with the Google rating and measured, adding the seven words of the post link while the page does not carry it
- **THEN** the word count of `<main>` is at most 890
