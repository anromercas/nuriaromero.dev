## MODIFIED Requirements

### Requirement: New sections close a measured gap

The post SHALL have at most twelve H2 sections. A new H2 SHALL be added only for a subtopic listed as a gap or a People Also Ask question in the dated sources of the approved outline (`seo/contenido/como-aparecer-en-google-maps-negocio-sevilla/esquema.md`) and not answered by the post, and each new section SHALL cite at least one official Google source with a link. No section SHALL be added to reach a word count.

#### Scenario: Gap section added

- **WHEN** a new H2 appears in the post
- **THEN** its subtopic is named in the approved outline's `## Estructura` and backed by a dated item of its `## Fuentes`, the section links an official Google help or developer page, and the intent test counts at most twelve H2 sections

#### Scenario: No measured sample

- **WHEN** the SERP and People Also Ask could not be measured for the revision
- **THEN** no new H2 section is added and the outline records the figures as "sin dato" with their reason

### Requirement: The edit is backed by recorded evidence

Before the content changes, `seo/contenido/como-aparecer-en-google-maps-negocio-sevilla/tema.md` and `esquema.md` SHALL be committed and approved by the owner, holding the measured volume of `como aparecer en google maps` with source and date, the People Also Ask questions and the dated sources of every figure; figures that could not be measured SHALL be recorded as "sin dato" with their reason.

#### Scenario: Evidence committed first

- **WHEN** the change reaches review
- **THEN** `tema.md` and `esquema.md` carry `Estado: aprobado (<date>)` and `- Modo: revisión`, and were committed before the content commit

## ADDED Requirements

### Requirement: The guide shows what the profile is made of

The section "¿Qué información debo completar en la ficha?" SHALL hold, after its lead paragraph, the original image `../../assets/blog/como-aparecer-en-google-maps-negocio-sevilla-ficha.svg` with a Spanish alt, showing a generic business profile with its category, reviews, hours and website, without Google's real interface or logos. The file SHALL weigh at most 100 KB.

#### Scenario: Diagram in place

- **WHEN** the intent test reads that section
- **THEN** its lead is still a direct-answer paragraph and the section contains the image with a non-empty alt
- **AND** `node scripts/check-seo-26.mjs` passes for the post

### Requirement: The guide closes the profile section with a checklist

The section "¿Qué información debo completar en la ficha?" SHALL contain the H3 `### Antes de dar por buena tu ficha` followed by a list of at least five checks the reader can verify on their own profile.

#### Scenario: Checklist present

- **WHEN** the intent test reads that section
- **THEN** it finds the H3 "Antes de dar por buena tu ficha" followed by at least five list items

### Requirement: The guide walks a neighbourhood example end to end

The post SHALL have one H2 with a hypothetical example of a Seville neighbourhood business (for example a hair salon in Nervión) that claims, verifies and completes its profile, whose lead names the neighbourhood and reads as an example; it SHALL NOT present invented results or figures as real.

#### Scenario: Example present

- **WHEN** the intent test reads the H2 leads
- **THEN** exactly one H2 lead names a Seville neighbourhood and contains "ejemplo" or "pongamos"

### Requirement: The guide answers the People Also Ask in a FAQ

The post SHALL have a `## Preguntas frecuentes` section before its closing section "¿Prefieres que te lo deje montado?", opening with a direct-answer paragraph and holding at least three H3 questions ending in "?" taken from the People Also Ask recorded in the outline sources. "¿Prefieres que te lo deje montado?" SHALL stay the last H2.

#### Scenario: FAQ present and closing section last

- **WHEN** the intent test reads the body
- **THEN** a `## Preguntas frecuentes` section has at least three `### ` headings ending in "?", and the last H2 is "¿Prefieres que te lo deje montado?"

### Requirement: Every figure carries a source and a date

Every number in the post body other than list markers, years and the neighbourhood example's step numbers SHALL sit in a sentence or list item that links its source, and the approved outline SHALL list that source with its consultation date.

#### Scenario: Figure without source

- **WHEN** QA or the reviewer finds a figure in the revised body
- **THEN** its sentence links the source and the outline's `## Fuentes` lists it with "(consultado <date>)"

### Requirement: The cover relates to Google Maps and a local business

The post cover SHALL be a new image that reads as "they find you on the map" (for example a Seville neighbourhood shop window with an "abierto" sign and a street map), without a real interface, logo or recognisable person, 16:9, at least 1280 px wide, within the weight guard of `scripts/check-seo-25.mjs`, with a Spanish alt of 5 to 20 words and a sourced entry in `src/assets/blog/credits.json`.

#### Scenario: Cover checks

- **WHEN** `node --test tests/blog-covers-content.test.js` runs
- **THEN** the post cover passes the 16:9, width, alt and credits tests and `esquema.md` records `- Portada: como-aparecer-en-google-maps-negocio-sevilla.jpg | alt: <texto> | aprobada (<date>)`
