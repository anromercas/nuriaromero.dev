## ADDED Requirements

### Requirement: A plan card says when its price is a minimum

The plan card of a service page SHALL show «Desde» before a one-time price, in the form `Desde 149 €`. A monthly price (`€/mes`) SHALL be shown as written in `src/data`, with no «Desde». The prices in `src/data`, the structured data, `llms.txt` and the page update dates SHALL NOT change because of this text.

#### Scenario: One-time prices

- **WHEN** a visitor looks at the plan cards of `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/desarrollo-software-medida/`, `/automatizaciones/` and `/inteligencia-artificial/`
- **THEN** they read `Desde 149 €` and `Desde 399 €`, three times `Desde 499 €`, `Desde 999 €`, `Desde 149 €` and `Desde 399 €`, in that page order

#### Scenario: Monthly plans

- **WHEN** a visitor looks at the plan cards of `/seo-local-sevilla/` and `/seo-para-ia/`
- **THEN** they read `300 €/mes + IVA` and `500 €/mes + IVA`, and `500 €/mes + IVA`, with no «Desde»

#### Scenario: The longest price at 320 px

- **WHEN** a plan card with its current price, or with `Desde 499 € + IVA`, is viewed at 320 px with the text at 100 % and at 200 %
- **THEN** the price is read whole in one or two lines, the figure and `€` are on the same line, and the page does not scroll horizontally

#### Scenario: The update date of the local SEO page

- **WHEN** this change is merged before 2027-01-14
- **THEN** the update date of `/seo-local-sevilla/` is the one it had before, because none of the files that date it has changed

### Requirement: The build check rejects a one-time price card without «Desde»

The SEO checks run in CI SHALL read the plan cards of every built page and fail, naming the page and the price, when a one-time price does not start with «Desde». Monthly prices SHALL be ignored. The check SHALL also fail, naming the page, when one of the five pages with one-time prices has no one-time price card to read.

#### Scenario: A card without «Desde»

- **WHEN** a built page has a plan card with `149 €`
- **THEN** the check exits with code 1 and names the page and `149 €`

#### Scenario: Correct and monthly cards

- **WHEN** the plan cards of the built pages hold `Desde 149 €`, with an ordinary or a no-break space, or `300 €/mes + IVA`
- **THEN** the check reports nothing about them

#### Scenario: No card to read

- **WHEN** `/automatizaciones/` is built with no one-time plan card
- **THEN** the check exits with code 1 and names `/automatizaciones/`
