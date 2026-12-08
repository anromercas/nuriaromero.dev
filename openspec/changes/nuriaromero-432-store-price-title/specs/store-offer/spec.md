## ADDED Requirements

### Requirement: The store title shows the published starting price

The page-owned title of `/tienda-online-sevilla/` SHALL start with "Diseño de tienda online en Sevilla", SHALL show "desde" followed by the starting price read from the store offer source (never typed), SHALL NOT contain the brand, the domain or "Pasarela de pago propia", and SHALL be at most 65 characters; the rendered `<title>` adds the brand suffix.

#### Scenario: Title with the price from the source

- **WHEN** the title test reads the store page data
- **THEN** its title equals "Diseño de tienda online en Sevilla desde 499 €", is at most 65 characters and contains "desde " followed by the store offer starting price
- **AND** the test fails on the title published before this change

#### Scenario: Rendered title and social title

- **WHEN** the build check reads the built `/tienda-online-sevilla/`
- **THEN** `<title>` is "Diseño de tienda online en Sevilla desde 499 € | Nuria Romero" and `og:title` is the page-owned title, both containing "desde 499 €"

#### Scenario: Keyword ownership unchanged

- **WHEN** the intent test reads the keyword registry and the page title and H1
- **THEN** "diseño tienda online sevilla" is still owned by `/tienda-online-sevilla/`, the title and the only H1 start with "Diseño de tienda online en Sevilla" and no title, H1 or H2 is retargeted to "tienda online sevilla"

### Requirement: The store head and offer follow the store offer source

The store page meta description SHALL show the starting price read from the store offer source as "desde 499 €", SHALL measure 140 to 160 characters and SHALL mention "pasarela de pago propia"; the title, the meta description, `og:title` and the price of the Service `Offer` SHALL all derive from that one source.

#### Scenario: Meta description with the price

- **WHEN** the description test reads the store page data
- **THEN** the description contains "desde 499 €" and "pasarela de pago propia", has 140 to 160 characters, and the store page data block holds no "€" literal

#### Scenario: A price change reaches every place

- **WHEN** the store starting price changes in the store offer source and the site is built and tested
- **THEN** the title, meta description, `og:title` and Service `Offer` price show the new value without other edits
- **AND** the unit tests fail while the `/tienda-online-sevilla/` line of `public/llms.txt` does not show that same price

#### Scenario: Price FAQ asked once

- **WHEN** the store FAQ is read
- **THEN** "¿Cuánto cuesta una tienda online en Sevilla?" appears exactly once and its answer mentions the management panel, card payment and training

#### Scenario: No price or promise changes

- **WHEN** the built store page is compared with the previous build
- **THEN** every euro amount it shows is still "499 €" and no text promises positions

#### Scenario: All checks pass

- **WHEN** `node --test tests/*.test.js`, `pnpm build` and `pnpm check:seo:dist` run
- **THEN** all pass, including the title test that failed before the change
