## MODIFIED Requirements

### Requirement: The page has a national "SEO para IA" placement

`/seo-para-ia/` SHALL be an indexable service page whose page-owned title (at most 65 characters, the brand suffix added by `brandedTitle()`, ADR 0016) and meta description (140 to 160 characters) contain "SEO para IA" and "Sevilla", and whose single H1 contains "SEO para IA" and not "Sevilla". Its title, H1 and section headings MUST NOT contain "consultor", "SEO local", "agencia SEO", "qué es" or any term registered to another page, and its title and meta description MUST NOT contain a price.

#### Scenario: Placement fields within limits

- **WHEN** the `seoParaIa` entry is read
- **THEN** its slug is `/seo-para-ia/`, its title has at most 65 characters, its description has 140 to 160 characters, title and description contain "SEO para IA" and "Sevilla", and the H1 contains "SEO para IA" and not "Sevilla"
- **AND** the test fails on the title and description published before this change

#### Scenario: No term of the home or the local page

- **WHEN** the title, the H1 and the section headings of the page are read
- **THEN** none contains "consultor", "SEO local" or "agencia SEO", the title does not contain "qué es", and the keyword ownership check on the built site reports no violation for the page

#### Scenario: Indexable and in the sitemap

- **WHEN** the site is built
- **THEN** `dist/seo-para-ia/index.html` has exactly one `<h1>`, a self-referencing canonical with a trailing slash, and `dist/sitemap-0.xml` lists `https://nuriaromero.dev/seo-para-ia/`

#### Scenario: No price in the title or the description

- **WHEN** the title and the description of `seoParaIa` are read
- **THEN** neither contains "€" nor a digit, `ownOffer` is still `false` and the Service JSON-LD still has no `offers`

### Requirement: The page is registered as the national GEO owner

The intent registry SHALL hold a row for `/seo-para-ia/` whose title, description, H1 and content signals are copied from the page, whose intent states national GEO/AEO scope from a Seville base and that the page owns no Seville-qualified keyword, and the keyword registry SHALL name `/seo-para-ia/` as the owner of "posicionamiento en ia" and "seo para ia", with both terms tracked for that page. The `/seo-local-sevilla/` intent row SHALL stay unchanged.

#### Scenario: Intent row matches the built page

- **WHEN** the intent check runs on the built site
- **THEN** the `/seo-para-ia/` row's signals are found in its title, description, H1 and visible text

#### Scenario: Ownership registered and respected

- **WHEN** the keyword registry is read and the ownership check runs on the built site
- **THEN** "posicionamiento en ia" and "seo para ia" are owned by `/seo-para-ia/`, both are tracked for it, and no other page targets them in its title, H1 or H2

#### Scenario: Local row unchanged

- **WHEN** the `/seo-local-sevilla/` intent row is compared with its previous value
- **THEN** it is identical

#### Scenario: Intent text states the Seville base without a Seville keyword

- **WHEN** the `/seo-para-ia/` intent row is read
- **THEN** its intent is "Commercial: contract SEO for AI answers (GEO/AEO), national scope from a Seville base; owns no Seville-qualified keyword (those stay with /seo-local-sevilla/)" and `keywordOwners` has no Seville-qualified keyword for `/seo-para-ia/`

## ADDED Requirements

### Requirement: The built head names Sevilla within the brand and length limits

The `check-seo-21` contract of the built `/seo-para-ia/` SHALL fail, naming each failure, when the `<title>` does not end with " | Nuria Romero", when its part before that suffix exceeds 65 characters, when the title or the meta description does not contain "Sevilla", when the meta description exceeds 160 characters, or when `og:title`, `twitter:title` or the `name` of a WebPage JSON-LD node differs from the page-owned title. The Service `name` SHALL stay the H1.

#### Scenario: Built page passes

- **WHEN** the site is built and `check-seo-21` runs
- **THEN** it exits 0: the `<title>` is "SEO para IA y GEO en Sevilla: que la IA entienda tu negocio | Nuria Romero", `og:title`, `twitter:title` and the WebPage `name` are "SEO para IA y GEO en Sevilla: que la IA entienda tu negocio", the meta description contains "Sevilla" and has at most 160 characters, and the Service `name` is "SEO para IA: que ChatGPT, Gemini y Google entiendan tu negocio"

#### Scenario: Head violations fail

- **WHEN** the contract is computed for a page whose title has no brand suffix, whose page-owned title has 66 characters, whose title or meta lacks "Sevilla", whose meta has 161 characters, or whose `og:title`, `twitter:title` or WebPage `name` differs from the page-owned title
- **THEN** each of those is reported as a failure

#### Scenario: All checks pass

- **WHEN** `node --test tests/*.test.js`, `pnpm build` and `pnpm check:seo:dist` run
- **THEN** all pass, including the contract tests that failed before the change
