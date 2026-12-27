## MODIFIED Requirements

### Requirement: Links that open a new tab say so in their accessible name

On every built page, parked pages included, the accessible name of each link that opens a new tab SHALL end with «(se abre en una pestaña nueva)» and SHALL contain the text the link shows at that width.

#### Scenario: Booking buttons at each width

- **WHEN** Chrome computes the name of every visible booking button at 320, 374, 375 and 1280 px, the header button and the one of the open mobile menu included
- **THEN** each name contains the text the button shows at that width and ends with «(se abre en una pestaña nueva)»

#### Scenario: Other links that open a new tab

- **WHEN** Chrome computes the names of the WhatsApp button, the LinkedIn, GitHub, Google Maps, Google reviews and AEPD links and the «Visitar …» buttons of the project cards
- **THEN** each name ends with «(se abre en una pestaña nueva)»

#### Scenario: The WhatsApp button says its name once

- **WHEN** Chrome computes the name and the description of the WhatsApp button
- **THEN** the name is «Escríbeme por WhatsApp (se abre en una pestaña nueva)» and the description is empty
- **AND** the button still shows the tooltip «Escríbeme por WhatsApp» over its whole round surface, and the corners outside the circle neither show it nor open WhatsApp
