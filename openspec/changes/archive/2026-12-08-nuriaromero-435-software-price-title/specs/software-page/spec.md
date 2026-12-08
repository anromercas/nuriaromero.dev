## ADDED Requirements

### Requirement: The software title shows the published starting price

The page-owned title of `/desarrollo-software-medida/` SHALL be "Desarrollo de software a medida en Sevilla" followed by "desde" and the software starting price read from the single price source (never typed), SHALL NOT contain "Aplicaciones web", the brand or the domain, and SHALL be at most 65 characters; the rendered `<title>` adds the brand suffix.

#### Scenario: Title with the price from the source

- **WHEN** the title test reads the software page data
- **THEN** its title equals "Desarrollo de software a medida en Sevilla desde 999 €", is at most 65 characters and does not contain "Aplicaciones web"
- **AND** the test fails on the title published before this change

#### Scenario: Rendered title and social title

- **WHEN** the build check reads the built `/desarrollo-software-medida/`
- **THEN** `<title>` is "Desarrollo de software a medida en Sevilla desde 999 € | Nuria Romero" and `og:title` is the page-owned title, both containing "desde 999 €"

#### Scenario: What the price covers

- **WHEN** the hero subtitle of the page is read
- **THEN** it says the price is for a first phase ("Primera fase desde 999 €") with a closed price ("precio cerrado")

### Requirement: The software head and offer follow the single price source

The software meta description SHALL show the starting price read from the single price source as "desde 999 €", SHALL still contain "aplicaciones web a medida" and "años de experiencia" and SHALL measure at most 160 characters; the title, the description, `og:title` and the Service `Offer` price SHALL all derive from that one value.

#### Scenario: Meta description with the price

- **WHEN** the description test reads the software page data
- **THEN** the description contains "desde 999 €", "aplicaciones web a medida" and "años de experiencia", has at most 160 characters, and the literal "999 €" appears only once in the services data file

#### Scenario: A price change reaches every place

- **WHEN** the software starting price changes in the single price source and the site is built and tested
- **THEN** the title, meta description, `og:title` and Service `Offer` price show the new value without other edits

#### Scenario: Nothing else changes

- **WHEN** the built page is compared with the previous build
- **THEN** every euro amount is unchanged, the H1 is still "Desarrollo de software a medida en Sevilla para tu empresa", "desarrollo de software a medida sevilla" is still owned by the page and no text promises positions or results

#### Scenario: All checks pass

- **WHEN** `node --test tests/*.test.js`, `pnpm build` and `pnpm check:seo:dist` run
- **THEN** all pass, including the title test that failed before the change
