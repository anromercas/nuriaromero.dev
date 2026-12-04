## MODIFIED Requirements

### Requirement: New sections close a measured gap

The post SHALL have at most ten H2 sections. A new H2 SHALL be added only for a subtopic listed as a gap or a People Also Ask question in the dated sources of the approved outline (`seo/contenido/cuanto-cuesta-una-pagina-web-en-sevilla/esquema.md`) and not answered by the post; no section SHALL be added to reach a word count.

#### Scenario: Gap section added

- **WHEN** a new H2 appears in the post
- **THEN** its subtopic is named in the approved outline's `## Estructura` and backed by a dated item of its `## Fuentes`, and the intent test counts at most ten H2 sections

#### Scenario: No measured sample

- **WHEN** the SERP and People Also Ask could not be measured for the revision
- **THEN** no new H2 section is added and the outline records the figures as "sin dato" with their reason

### Requirement: The edit is backed by recorded evidence

Before the content changes, `seo/contenido/cuanto-cuesta-una-pagina-web-en-sevilla/tema.md` and `esquema.md` SHALL be committed and approved by the owner, holding the measured volume of `cuanto cuesta una pagina web en sevilla` with source and date, the People Also Ask questions and the dated sources of every figure; figures that could not be measured SHALL be recorded as "sin dato" with their reason.

#### Scenario: Evidence committed first

- **WHEN** the change reaches review
- **THEN** `tema.md` and `esquema.md` carry `Estado: aprobado (<date>)` and `- Modo: revisión`, and were committed before the content commit

### Requirement: Published rates come from the single price source

Every euro amount in the post body SHALL be the `from` value of a tier of `disenoWeb.pricing.tiers` (`src/data/services.ts`) or `STORE_FROM` (`src/data/store-offer.ts`), and every number of three or more digits outside link URLs and list markers SHALL be one of those amounts or the year of `updatedDate`. The body SHALL NOT use "euro", "euros" or "EUR". A price change in those sources without the same change in the post SHALL fail the unit tests.

#### Scenario: Drift between post and source fails

- **WHEN** a tier `from`, `name` or `includes` item in `disenoWeb.pricing.tiers` differs from the post's table or price answer
- **THEN** `node --test tests/price-post-intent.test.js` fails naming the differing tier

#### Scenario: Foreign figure fails

- **WHEN** the body contains a euro amount that is neither a tier `from` value nor `STORE_FROM` (for example "800 €"), a currency word, or a number of three or more digits that is none of those amounts nor the year of `updatedDate` (for example "5.000")
- **THEN** the intent test fails listing the offending figures

#### Scenario: Store price allowed

- **WHEN** the body says the store starts at the value of `STORE_FROM` ("499 €")
- **THEN** the intent test passes

## ADDED Requirements

### Requirement: The guide shows what makes up the price

The section "¿Qué hace variar el presupuesto de una web?" SHALL hold, after its lead paragraph, the original image `../../assets/blog/cuanto-cuesta-una-pagina-web-en-sevilla-precio.svg` with a Spanish alt, showing the parts of a web budget (design, content, features, domain and hosting, maintenance) without a real interface or a logo. The file SHALL weigh at most 100 KB.

#### Scenario: Diagram in place

- **WHEN** the intent test reads that section
- **THEN** its lead is still a direct-answer paragraph and the section contains the image with a non-empty alt
- **AND** `node scripts/check-seo-26.mjs` passes for the post

### Requirement: The guide works an illustrative neighbourhood case

The post SHALL have one H2 with an example of a Seville neighbourhood business whose lead paragraph says the example is "ilustrativo" and whose budget breakdown uses only the published amounts allowed by the price-source requirement; third-party costs (domain, hosting) SHALL be named without a figure.

#### Scenario: Case marked as illustrative

- **WHEN** the intent test finds the H2 whose lead names a Seville neighbourhood
- **THEN** the lead contains "ilustrativo" and the foreign-figure test still passes

### Requirement: The guide answers the People Also Ask in a FAQ

The post SHALL have a `## Preguntas frecuentes` section before its closing section "¿Cómo trabajo en cada proyecto?", opening with a direct-answer paragraph and holding at least three H3 questions ending in "?" taken from the People Also Ask recorded in the outline sources, each answered in its first paragraph.

#### Scenario: FAQ present

- **WHEN** the intent test reads the body
- **THEN** a `## Preguntas frecuentes` section exists with at least three `### ` headings ending in "?"

### Requirement: The cover relates to the topic

The post cover SHALL be a new image about a web budget (no real interface, logo or recognisable person), 16:9, at least 1280 px wide, within the weight guard of `scripts/check-seo-25.mjs`, with a Spanish alt of 5 to 20 words and a sourced entry in `src/assets/blog/credits.json`, approved by the owner at "Aprobación 3 (portada)".

#### Scenario: Cover checks

- **WHEN** `node --test tests/blog-covers-content.test.js` runs
- **THEN** the post cover passes the 16:9, width, alt and credits tests and `esquema.md` records `- Portada: cuanto-cuesta-una-pagina-web-en-sevilla.jpg | alt: <texto> | aprobada (<date>)`
