## ADDED Requirements

### Requirement: The automation title shows the published starting price

The page-owned title of `/automatizaciones/` SHALL contain "Automatización de procesos en Sevilla", "desde" followed by the automation starting price read from one constant of the site data (never typed), SHALL NOT contain the brand or the domain, and SHALL be at most 65 characters; the rendered `<title>` adds the brand suffix.

#### Scenario: Title with the price from the constant

- **WHEN** the title test reads the automation page data
- **THEN** its title equals "Automatización de procesos en Sevilla desde 149 € | n8n y Make" and is at most 65 characters
- **AND** the test fails on the title published before this change

#### Scenario: Rendered title and social title

- **WHEN** the build check reads the built `/automatizaciones/`
- **THEN** `<title>` is "Automatización de procesos en Sevilla desde 149 € | n8n y Make | Nuria Romero" and `og:title` is the page-owned title, both containing "desde 149 €"

### Requirement: The automation price lives in one constant

The automation starting price SHALL be written once in the site data; the price block, the meta description, the title and the Service `Offer` SHALL read that value, and the title and the price block SHALL present it as a "desde" price.

#### Scenario: One typed price

- **WHEN** the automation page data block is searched
- **THEN** it contains no typed "149" figure, and its `pricing.from`, title and description all contain the constant's value

#### Scenario: A price change reaches every place

- **WHEN** the automation starting price constant changes and the site is built and tested
- **THEN** the title, the price block, the meta description and the Service `Offer` price show the new value without other edits

#### Scenario: Starting price wording

- **WHEN** the title and the price block of the built page are read
- **THEN** both show the price preceded by "desde"

#### Scenario: Nothing else changes

- **WHEN** the built page is compared with the previous build
- **THEN** every euro amount is unchanged, the H1 is still "Automatización de procesos en Sevilla: que tu negocio trabaje solo" and no text promises positions or results

#### Scenario: All checks pass

- **WHEN** `node --test tests/*.test.js`, `pnpm build` and `pnpm check:seo:dist` run
- **THEN** all pass, including the title test that failed before the change
