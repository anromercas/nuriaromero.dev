# geo-guide-post Specification

## Purpose
Defines what the GEO guide `/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/` guarantees as the informational spoke of `/seo-para-ia/` and `/seo-local-sevilla/`: its intent signals, direct answers, in-text links, no competition with the owner of "seo para ia", honest claims, sourced figures, a real update date and recorded evidence behind any content change.

## Requirements

### Requirement: The guide keeps its intent signals

The post SHALL keep its URL and `pubDate` (2026-09-21), a title and H1 containing "Qué es el GEO", a meta description of at most 160 characters containing "Guía práctica", the H2 "Respuesta corta", the H2 "¿Qué cuatro cosas puedes hacer ya?" holding an ordered list, and "¿Prefieres que te lo monte alguien?" as its last H2. The links to `/seo-local-sevilla/` and `/diseno-web-sevilla/` in the body SHALL stay absolute (`https://nuriaromero.dev/...`).

#### Scenario: Signals pinned in source

- **WHEN** `node --test tests/geo-post-intent.test.js` reads the post
- **THEN** the title contains "Qué es el GEO", the description has at most 160 characters and contains "Guía práctica", the headings "Respuesta corta" and "¿Qué cuatro cosas puedes hacer ya?" exist, the latter section contains a numbered list, and the last H2 is "¿Prefieres que te lo monte alguien?"

#### Scenario: Signals in the built post

- **WHEN** `pnpm check:seo:dist` runs after `pnpm build`
- **THEN** `check-seo-07`, `check-seo-08` and `check-seo-09` pass for the post

### Requirement: Every section opens with a direct answer

Every H2 section of the post SHALL open with a paragraph of one or two sentences and 15 to 45 words that answers its heading, before any list, table or image.

#### Scenario: Direct answers

- **WHEN** the intent test applies `isDirectAnswer` to every H2 lead
- **THEN** no section fails
- **AND** the test fails on the post published before this change

### Requirement: The text links the AI service and the Maps guide

The body, outside its closing section, SHALL link `/seo-para-ia/` and `/blog/como-aparecer-en-google-maps-negocio-sevilla/` inside running text, each with a descriptive Spanish anchor and the trailing slash. The anchor to `/seo-para-ia/` SHALL NOT contain "consultor" or "SEO local".

#### Scenario: In-text links present

- **WHEN** the intent test reads every section except the last one
- **THEN** it finds a Markdown link to `/seo-para-ia/` and one to `/blog/como-aparecer-en-google-maps-negocio-sevilla/` (relative or absolute on `https://nuriaromero.dev`), with non-empty anchors

### Requirement: The guide does not compete with the AI service page

The post's title, H1, H2 and H3 headings SHALL NOT contain the terms owned by `/seo-para-ia/` ("seo para ia", "posicionamiento en ia", after `normaliseTerm`). A FAQ answer that mentions either term SHALL link `/seo-para-ia/`. The post's own informational term, approved in `tema.md`, SHALL be registered in `keywordOwners` with the post URL and SHALL NOT be one of those two terms.

#### Scenario: No owned term in headings

- **WHEN** the intent test normalises the title and every `## ` and `### ` heading
- **THEN** none contains "seo para ia" or "posicionamiento en ia"

#### Scenario: Term registered

- **WHEN** `node --test tests/keyword-ownership.test.js` runs
- **THEN** exactly one `keywordOwners` row points to `/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/` and its keyword is the one recorded in the approved `tema.md`
- **AND** `check-seo-07` reports no ownership violation in the build

### Requirement: The edit is backed by recorded evidence

Before the content changes, `seo/contenido/que-es-geo-posicionamiento-ia-negocios-sevilla/tema.md` and `esquema.md` SHALL be committed and approved by the owner, carrying `- Modo: revisión`, the measured volume of the post's term with source and date, the People Also Ask questions and the dated sources of every figure; figures that could not be measured SHALL be recorded as "sin dato" with their reason.

#### Scenario: Evidence committed first

- **WHEN** the change reaches review
- **THEN** `tema.md` and `esquema.md` carry `Estado: aprobado (<date>)` and `- Modo: revisión`, and were committed before the content commit

### Requirement: New sections close a measured gap

The post SHALL have at most nine H2 sections (the seven published plus the example and the FAQ). A new H2 SHALL be added only for a subtopic named in the approved outline's `## Estructura` and backed by a dated item of its `## Fuentes`; no section SHALL be added to reach a word count.

#### Scenario: Gap section added

- **WHEN** a new H2 appears in the post
- **THEN** its subtopic is in the approved outline and the intent test counts at most nine H2 sections

#### Scenario: No measured sample

- **WHEN** the SERP and People Also Ask could not be measured for the revision
- **THEN** the FAQ is not added and the outline records the questions as "sin dato" with their reason

### Requirement: The guide shows where an assistant gets a business's data

The H2 "¿Qué es el GEO, la versión del SEO para la inteligencia artificial?" SHALL hold, after its lead paragraph, the original image `../../assets/blog/que-es-geo-posicionamiento-ia-negocios-sevilla-fuentes.svg` with a Spanish alt, showing four sources (website, Google business profile, directories, reviews) feeding a generic assistant, without any real assistant interface, brand or logo. The file SHALL weigh at most 100 KB.

#### Scenario: Diagram in place

- **WHEN** the intent test reads that section
- **THEN** its lead is still a direct-answer paragraph and the section contains the image with a non-empty alt that names the four sources
- **AND** `node scripts/check-seo-26.mjs src/content/blog/que-es-geo-posicionamiento-ia-negocios-sevilla.md` passes

### Requirement: The guide walks an illustrative neighbourhood example

The post SHALL have one H2 with a hypothetical example of a Seville neighbourhood business asked about through an assistant (for example "¿dónde corto el pelo en Nervión?"), listing the data the assistant could use and where each comes from. Its lead SHALL name the neighbourhood and say it is an example; the section SHALL NOT present invented results, figures or recommendations as real.

#### Scenario: Example present

- **WHEN** the intent test reads the H2 leads
- **THEN** exactly one lead names a Seville neighbourhood and contains "ejemplo" or "ilustrativo", and its section contains an unordered list of at least three items and no numbered list

### Requirement: The guide answers the People Also Ask in a FAQ

The post SHALL have a `## Preguntas frecuentes` section right before "¿Prefieres que te lo monte alguien?", opening with a direct-answer paragraph and holding at least two H3 questions ending in "?" taken from the Spanish People Also Ask measured and recorded in the approved outline, written as plain headings and paragraphs (no `<details>`). With fewer than two such questions the H2 SHALL be omitted.

#### Scenario: FAQ present

- **WHEN** the intent test reads the body
- **THEN** the second-to-last H2 is "Preguntas frecuentes", it has at least two `### ` headings ending in "?", and the body contains no `<details>`

#### Scenario: Owner merges measured questions

- **WHEN** the owner merges two measured People Also Ask questions into one H3, as recorded in `tema.md`
- **THEN** the merged H3 counts as one question and the FAQ still holds at least two `### ` headings

#### Scenario: Too few Spanish questions

- **WHEN** fewer than two relevant Spanish People Also Ask questions are measured
- **THEN** the "Preguntas frecuentes" H2 is omitted and no invented question is added

### Requirement: The guide never promises a recommendation

No sentence of the post SHALL state that an assistant or Google will recommend, cite or mention the business, and every sentence with "garantiz" SHALL be negated (PRODUCT.md, invariant "No promised rankings").

#### Scenario: Promise fails

- **WHEN** a sentence contains "garantiz", or a future or "va a" form of "recomendar", "citar" or "mencionar", without "no", "ninguna", "ningún", "nadie", "nada" or "sin"
- **THEN** the intent test fails listing that sentence

### Requirement: Every figure carries a source and a date

Every number in the body other than list markers and years SHALL sit in a sentence or list item that links its source, and the approved outline SHALL list that source with its consultation date.

#### Scenario: Figure without source

- **WHEN** QA or the reviewer finds a figure in the revised body
- **THEN** its sentence links the source and the outline's `## Fuentes` lists it with "(consultado <date>)"

### Requirement: The cover relates to AI and a local business

The post cover SHALL be a new image that reads as "someone asks an assistant about a local business" (for example a shopkeeper speaking to a phone with the voice microphone active), without a real interface, brand, assistant logo or recognisable person, 16:9, at least 1280 px wide, within the weight guard of `scripts/check-seo-25.mjs`, with a Spanish alt of 5 to 20 words and a sourced entry in `src/assets/blog/credits.json`.

#### Scenario: Cover checks

- **WHEN** `node --test tests/blog-covers-content.test.js` runs
- **THEN** the post cover passes the 16:9, width, alt and credits tests and `esquema.md` records `- Portada: que-es-geo-posicionamiento-ia-negocios-sevilla.jpg | alt: <texto> | aprobada (<date>)`

### Requirement: The update date is real

The post SHALL carry `updatedDate`, set by `scripts/blog-revise.mjs` to the revision date, not earlier than `pubDate` and not in the future.

#### Scenario: Update date coherent

- **WHEN** the intent test reads the frontmatter
- **THEN** `updatedDate` exists, is on or after 2026-09-21 and not after today, and the built post shows "Actualizado el" with that date
