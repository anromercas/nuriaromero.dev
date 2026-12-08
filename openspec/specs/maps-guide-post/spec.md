# maps-guide-post Specification

## Purpose

Defines what the Google Maps guide `/blog/como-aparecer-en-google-maps-negocio-sevilla/` guarantees as the owner of the term `como aparecer en google maps` and the main spoke of `/seo-local-sevilla/`: its intent signals, direct answers that open each section, a contextual link to the hub, honest claims backed by official sources, a real update date, and measured SERP and competitor evidence behind any content change.

## Requirements

### Requirement: The guide works its registered term

The post `/blog/como-aparecer-en-google-maps-negocio-sevilla/` SHALL keep its title and H1 working `como aparecer en google maps` and SHALL have a meta description of at most 160 characters that contains "Google Maps" and "Perfil de Empresa". Its `intentMatrix` signals (title, description, H1 and the content headings "¿Cómo conecto la ficha con mi página web?" and "¿Prefieres que te lo deje montado?") SHALL appear in the built post.

#### Scenario: Term in title, H1 and description

- **WHEN** the intent test reads the post frontmatter
- **THEN** the normalised title contains "como aparecer en google maps", the description has at most 160 characters and contains "Google Maps" and "Perfil de Empresa"
- **AND** the test fails on the description published before this change

#### Scenario: Intent signals in the built post

- **WHEN** the intent check runs on the built site
- **THEN** the post title, description, H1 and both content headings contain their signals

### Requirement: Every section opens with a direct answer

Each H2 section of the post SHALL open with a paragraph (not a list or table) of one or two sentences and 15 to 45 words that answers the heading's question on its own, before any context, list or link.

#### Scenario: Leads measured on the Markdown

- **WHEN** the intent test reads each H2 section of the post
- **THEN** its first block is a paragraph of one or two sentences and 15 to 45 words
- **AND** the test fails on the post published before this change

### Requirement: New sections close a measured gap

The post SHALL have at most twelve H2 sections. A new H2 SHALL be added only for a subtopic listed as a gap or a People Also Ask question in the dated sources of the approved outline (`seo/contenido/como-aparecer-en-google-maps-negocio-sevilla/esquema.md`) and not answered by the post, and each new section SHALL cite at least one official Google source with a link. No section SHALL be added to reach a word count.

#### Scenario: Gap section added

- **WHEN** a new H2 appears in the post
- **THEN** its subtopic is named in the approved outline's `## Estructura` and backed by a dated item of its `## Fuentes`, the section links an official Google help or developer page, and the intent test counts at most twelve H2 sections

#### Scenario: No measured sample

- **WHEN** the SERP and People Also Ask could not be measured for the revision
- **THEN** no new H2 section is added and the outline records the figures as "sin dato" with their reason

### Requirement: The guide links to its hub

The post body SHALL contain a contextual link to `/seo-local-sevilla/` with the trailing slash, and the related links and the reciprocal pair between the post and `/seo-local-sevilla/` SHALL stay.

#### Scenario: Hub link in the body

- **WHEN** the intent test reads the post Markdown
- **THEN** the body has a link whose target is exactly `/seo-local-sevilla/`

#### Scenario: Related block and pair kept

- **WHEN** the link checks run on the built site
- **THEN** every link row of the post appears with its anchor and the reciprocal pair with `/seo-local-sevilla/` holds in both directions

### Requirement: The guide makes no promise of position

The post SHALL NOT promise a Google position, a result or a recommendation by an AI assistant; every sentence that mentions a guarantee SHALL be negated.

#### Scenario: Guarantees only in negative form

- **WHEN** the intent test scans each sentence of the post body containing "garantiz"
- **THEN** the sentence also contains a negation ("no", "ninguna", "ningún", "nadie" or "sin")

### Requirement: The update date reflects the real content change

The post SHALL carry an `updatedDate` equal to the date of the commit that changes its content, not earlier than `pubDate` and not later than the build date; the visible "Actualizado el" label, `Article.dateModified` and the sitemap `lastmod` SHALL show that date.

#### Scenario: Update date set and coherent

- **WHEN** the intent test reads the frontmatter
- **THEN** `updatedDate` exists, is on or after `pubDate` and is not in the future

#### Scenario: Built dates agree

- **WHEN** the freshness check runs on the built post
- **THEN** the "Actualizado el" `time` element, `Article.dateModified` and the sitemap `lastmod` carry the same date

### Requirement: The edit is backed by recorded evidence

Before the content changes, `seo/contenido/como-aparecer-en-google-maps-negocio-sevilla/tema.md` and `esquema.md` SHALL be committed and approved by the owner, holding the measured volume of `como aparecer en google maps` with source and date, the People Also Ask questions and the dated sources of every figure; figures that could not be measured SHALL be recorded as "sin dato" with their reason.

#### Scenario: Evidence committed first

- **WHEN** the change reaches review
- **THEN** `tema.md` and `esquema.md` carry `Estado: aprobado (<date>)` and `- Modo: revisión`, and were committed before the content commit

### Requirement: CWV are measured before and after the edit

The CWV record SHALL hold the median of three Lighthouse mobile runs of the post before the content change and after it.

#### Scenario: CWV before and after

- **WHEN** the change reaches review
- **THEN** the CWV record shows LCP, CLS, TBT and the LCP element of the post before and after the change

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
