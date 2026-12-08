# restaurant-web-post Specification

## Purpose
The blog guide on what a restaurant website needs (/blog/pagina-web-para-restaurantes-que-necesita/): its URL and date signals, direct answers, journey diagram, own-web-versus-platforms table, neighbourhood example and FAQ, without promising bookings and without competing with the parked page /web-para-restaurantes-sevilla/.

## Requirements

### Requirement: The guide keeps its URL and date signals

The post SHALL keep its slug `pagina-web-para-restaurantes-que-necesita`, its URL and its `pubDate` (2026-06-24), a title containing "restaurante", a meta description of at most 160 characters, the H2 "Respuesta corta" as its first H2, and a closing H2 as its last section that links `/web-para-restaurantes-sevilla/` and `/contacto/`.

#### Scenario: Signals pinned in source

- **WHEN** `node --test tests/restaurant-post-intent.test.js` reads the post
- **THEN** `pubDate` is 2026-06-24, the title contains "restaurante", the description has at most 160 characters, the first H2 is "Respuesta corta" and the last H2 section links `/web-para-restaurantes-sevilla/` and `/contacto/`

#### Scenario: Signals in the built post

- **WHEN** `pnpm check:seo:dist` runs after `pnpm build`
- **THEN** every check passes and the built post keeps one H1 equal to its title and the closing band with the booking link (`tests/blog-post-template.test.js`)

### Requirement: Every section opens with a direct answer

Every H2 section of the post SHALL open with a paragraph of one or two sentences and 15 to 45 words that answers its heading, before any list, table, image or H3.

#### Scenario: Direct answers

- **WHEN** the intent test applies `isDirectAnswer` to every H2 lead
- **THEN** no section fails
- **AND** the test fails on the post published before this change

### Requirement: The guide does not compete with the parked restaurant page

The post's title and its H2 and H3 headings SHALL NOT contain "web para restaurante" or "diseno web restaurante" after `normaliseTerm` (which also covers the plural "web para restaurantes"), so only `/web-para-restaurantes-sevilla/` targets those terms. The post SHALL NOT add a `keywordOwners` row (ADR 0013: no owner role); its measured term SHALL be recorded in the approved `tema.md`.

#### Scenario: No niche term in headings

- **WHEN** the intent test normalises the title and every `## ` and `### ` heading
- **THEN** none contains "web para restaurante" or "diseno web restaurante"
- **AND** the test fails on the post published before this change (closing H2 "¿Qué incluyo yo en una web para restaurantes?")

#### Scenario: No owner row

- **WHEN** the intent test reads `keywordOwners` from `src/data/seo-intents.ts`
- **THEN** no row points to `/blog/pagina-web-para-restaurantes-que-necesita/`

### Requirement: The edit is backed by recorded evidence

Before the content changes, `seo/contenido/pagina-web-para-restaurantes-que-necesita/tema.md` and `esquema.md` SHALL be committed and approved by the owner, carrying `- Modo: revisión`, the measured volume of the post's term with source and date, the People Also Ask questions and the dated sources of every figure; figures that could not be measured SHALL be recorded as "sin dato" with their reason.

#### Scenario: Evidence committed first

- **WHEN** the change reaches review
- **THEN** `tema.md` and `esquema.md` carry `Estado: aprobado (<date>)` and `- Modo: revisión`, and were committed before the content commit

### Requirement: New sections close a measured gap

The post SHALL have at most eight H2 sections (the five published, the example, the FAQ and at most one more). A new H2 SHALL be added only for a subtopic named in the approved outline's `## Estructura` and backed by a dated item of its `## Fuentes`; no section SHALL be added to reach a word count.

#### Scenario: Gap section added

- **WHEN** a new H2 appears in the post
- **THEN** its subtopic is in the approved outline and the intent test counts at most eight H2 sections

#### Scenario: No measured sample

- **WHEN** the SERP and People Also Ask could not be measured for the revision
- **THEN** the FAQ is not added and the outline records the questions as "sin dato" with their reason

### Requirement: The guide compares the own website with platforms

The H2 about external platforms SHALL hold, after its lead, a three-column text table comparing the own website ("web propia") with external platforms, with one row each for what the restaurant controls, pays and keeps. Cells SHALL have no right alignment and no money or percentage figure; an official figure SHALL go in a paragraph of the same H2 with its link and date.

#### Scenario: Table present

- **WHEN** the intent test reads the platforms section
- **THEN** it finds a table of exactly three columns whose header mentions "web propia" and "plataformas", with body rows whose first cells contain "controlas", "pagas" and "llevas"
- **AND** no table cell contains a money or percentage figure

### Requirement: The guide shows the customer journey

The H2 "Respuesta corta" SHALL hold, after its lead paragraph, the original image `../../assets/blog/pagina-web-para-restaurantes-que-necesita-recorrido.svg` with a Spanish alt, showing the steps "search in Google or Maps", "look at the menu" and "book or call", without any real interface, brand or logo. The file SHALL weigh at most 100 KB.

#### Scenario: Diagram in place

- **WHEN** the intent test reads that section
- **THEN** its lead is still a direct-answer paragraph and the section contains the image with a non-empty alt that names Google, the menu ("carta") and booking ("reserva")
- **AND** `node scripts/check-seo-26.mjs src/content/blog/pagina-web-para-restaurantes-que-necesita.md` passes

### Requirement: The guide walks an illustrative neighbourhood example

The post SHALL have one H2 with a hypothetical example of a Seville neighbourhood restaurant or bar (for example a tapas bar in Triana) going through the customer journey. Its lead SHALL name the neighbourhood and say it is an example; the section SHALL hold a list of at least three items and SHALL NOT present invented results, figures, clients or bookings as real.

#### Scenario: Example present

- **WHEN** the intent test reads the H2 leads
- **THEN** exactly one lead names a Seville neighbourhood and contains "ejemplo" or "ilustrativo", and its section contains a list of at least three items

### Requirement: The guide answers the People Also Ask in a FAQ

The post SHALL have a `## Preguntas frecuentes` section right before the closing H2, opening with a direct-answer paragraph and holding at least three H3 questions ending in "?" taken verbatim from the People Also Ask recorded in the approved outline, written as plain headings and paragraphs (no `<details>`).

#### Scenario: FAQ present

- **WHEN** the intent test reads the body
- **THEN** the second-to-last H2 is "Preguntas frecuentes", it has at least three `### ` headings ending in "?", and the body contains no `<details>`

### Requirement: The guide never promises bookings

No sentence of the post SHALL state that the website guarantees or will bring bookings, clients or tables, and every sentence with "garantiz" SHALL be negated (PRODUCT.md, invariant "No promised rankings").

#### Scenario: Promise fails

- **WHEN** a sentence contains "garantiz", or a future or "va a" form of "traer", "conseguir", "llenar" or "aumentar" together with "reservas", "clientes" or "mesas", without "no", "ninguna", "ningún", "nadie", "nada" or "sin"
- **THEN** the intent test fails listing that sentence

### Requirement: Every figure carries a source and a date

Every money or percentage figure in the body SHALL sit in an H2 section that links an external `https://` source, and the approved outline SHALL list that source with its consultation date. Other numbers (list markers, H3 numbering, years) are exempt.

#### Scenario: Money figure without source

- **WHEN** an H2 section of the body contains a figure followed by "€", "euros", "%" or "por ciento" and no Markdown link to an `https://` URL
- **THEN** the intent test fails naming that section

#### Scenario: Source dated

- **WHEN** QA or the reviewer finds a figure in the revised body
- **THEN** the outline's `## Fuentes` lists its source with "(consultado <date>)"

### Requirement: The cover shows a restaurant

The post cover SHALL be a new image that reads as a Seville restaurant table (for example the menu, a generic QR pattern and a phone lying with its screen off), without a real interface, brand, logo, readable text, scannable code or recognisable person, 16:9, at least 1280 px wide, within the weight guard of `scripts/check-seo-25.mjs`, with a Spanish alt of 5 to 20 words and a sourced entry in `src/assets/blog/credits.json`.

#### Scenario: Cover checks

- **WHEN** `node --test tests/blog-covers-content.test.js` runs
- **THEN** the post cover passes the 16:9, width, alt and credits tests and `esquema.md` records `- Portada: pagina-web-para-restaurantes-que-necesita.jpg | alt: <texto> | aprobada (<date>)`

### Requirement: The update date is real

The post SHALL carry `updatedDate`, set by `scripts/blog-revise.mjs` to the revision date, not earlier than `pubDate` and not in the future.

#### Scenario: Update date coherent

- **WHEN** the intent test reads the frontmatter
- **THEN** `updatedDate` exists, is on or after 2026-06-24 and not after today, and the built post shows "Actualizado el" with that date
