## ADDED Requirements

### Requirement: The AI page title shows the published starting price

The page-owned title of `/inteligencia-artificial/` SHALL contain "Inteligencia artificial para empresas en Sevilla" followed by "desde" and the AI starting price read from the exported constant `AI_FROM` of the site data (never typed), SHALL NOT contain the brand or the domain, and SHALL be at most 65 characters; the rendered `<title>` adds the brand suffix (ADR 0016).

#### Scenario: Title with the price from the constant

- **WHEN** the title test reads the AI page data
- **THEN** its title equals "Inteligencia artificial para empresas en Sevilla desde 399 €" and is at most 65 characters
- **AND** the test fails on the title published before this change

#### Scenario: Rendered title and social title

- **WHEN** the build check reads the built `/inteligencia-artificial/`
- **THEN** `<title>` is "Inteligencia artificial para empresas en Sevilla desde 399 € | Nuria Romero", `og:title` is the page-owned title, and both contain "desde 399 €"

### Requirement: The AI title and price block share one price constant

The AI starting price SHALL be written once, in `AI_FROM`; the title, the price block, the cost answer and the Service `Offer` SHALL read that value, the source of the title SHALL interpolate `${AI_FROM}` (a value comparison alone is not enough, because `WEB_FROM` is also "399 €"), and the title SHALL present it as a "desde" price.

#### Scenario: The title source interpolates the constant

- **WHEN** the source of `src/data/services.ts` is read
- **THEN** `AI_FROM` is exported, the `inteligenciaArtificial` title is a template literal containing `desde ${AI_FROM}`, and the `inteligenciaArtificial` block contains no typed "399"

#### Scenario: A price change reaches the title and the price block

- **WHEN** `AI_FROM` changes and the site is built and tested
- **THEN** the title, the price block and the Service `Offer` price show the new value without other edits

#### Scenario: Nothing else changes

- **WHEN** the built page is compared with the previous build
- **THEN** every euro amount is unchanged, the H1 is still "Inteligencia artificial para empresas en Sevilla", the meta description is unchanged and no text promises positions, results or AI recommendations

#### Scenario: All checks pass

- **WHEN** `node --test tests/*.test.js`, `pnpm build` and `pnpm check:seo:dist` run
- **THEN** all pass, including the title test that failed before the change
