# more-clients-post Specification

## Purpose
Defines what the plain-language post `/blog/como-conseguir-mas-clientes-negocio-sevilla/` guarantees as the informational entry point for a Seville business owner who wants more clients and does not yet know the word SEO: measured demand, direct answers, the Google questions answered, jargon explained, SEO named only towards the end with a link to `/seo-local-sevilla/`, honest claims and figures, and draft-only until the owner publishes.

## Requirements

### Requirement: The topic is backed by measured demand

Before the outline is written, `seo/contenido/como-conseguir-mas-clientes-negocio-sevilla/tema.md` SHALL be committed and approved by the owner, recording the volume in Spain of the main search and of each measured variant with source (Google Ads through DataForSEO) and date, the Search Console figures of the story with their date range, and the measured People Also Ask questions. A figure that could not be measured SHALL be recorded as "sin dato" with its reason.

#### Scenario: Demand recorded before the outline

- **WHEN** the outline `esquema.md` is committed
- **THEN** `tema.md` was committed before it, carries `Estado: aprobado (<date>)`, and every volume in it names DataForSEO and a date or says "sin dato" with a reason

### Requirement: The main keyword is informational and unowned

The main keyword of `tema.md` SHALL be an informational "conseguir / atraer / encontrar clientes" variant and SHALL NOT contain any term of `keywordOwners`.

#### Scenario: No owned keyword

- **WHEN** the main keyword of `tema.md` is normalised with `normaliseTerm`
- **THEN** it contains none of the `keywordOwners` terms of `src/data/seo-intents.ts`

### Requirement: The post answers the search and the Google questions

The post SHALL have a title containing "conseguir más clientes" and "Sevilla", a meta description of at most 160 characters containing "Google Maps", "## Respuesta corta" as its first H2, and SHALL answer, as H2 or H3 headings whose normalised text contains the normalised question, "¿Cómo puedo encontrar más clientes para mi negocio?", "¿Qué debo poner en mi negocio para atraer clientes?" and "¿Cómo atraer clientes rápidamente?".

#### Scenario: Questions answered

- **WHEN** `node --test tests/more-clients-post-intent.test.js` reads the post
- **THEN** the title, description and first H2 match, and each of the three questions is found among the `## ` and `### ` headings

### Requirement: Every section opens with a direct answer

Every H2 section of the post SHALL open with a paragraph of one or two sentences and 15 to 45 words that answers its heading, before any list, table or image, and every FAQ answer SHALL answer its question in its first sentence.

#### Scenario: Direct answers

- **WHEN** the intent test applies `isDirectAnswer` to every H2 lead
- **THEN** no section fails

### Requirement: The post speaks the client's words and names SEO only at the end

The body SHALL use the phrases "más clientes", "Google Maps" and "visibilidad". The word "SEO" SHALL NOT appear in the title, the description or any section before the one that names the job; that section SHALL be in the last third of the H2 sections (excluding "Preguntas frecuentes") and SHALL contain a sentence matching "se (le )?llama SEO local".

#### Scenario: SEO named late

- **WHEN** the intent test scans the title, description and sections in order
- **THEN** the first section containing `\bSEO\b` is the naming section, it holds "se llama SEO local" or "se le llama SEO local", and its index is in the last third of the non-FAQ H2 sections

#### Scenario: Client words present

- **WHEN** the intent test reads the body
- **THEN** it finds "más clientes", "Google Maps" and "visibilidad"

### Requirement: Technical terms are explained at first use

Every technical term the post uses (at least "Perfil de Empresa de Google", "SEO local" and, if used, "palabra clave" and reviews as a ranking factor) SHALL be explained in plain words in the sentence where it first appears.

#### Scenario: Jargon explained

- **WHEN** the reviewer or QA reads the first occurrence of each technical term
- **THEN** that sentence explains it in plain words (voice checklist item 4)

### Requirement: The post links the local SEO service descriptively

The naming section or a later one, outside headings, SHALL link `/seo-local-sevilla/` (root-relative or absolute on `https://nuriaromero.dev`, with trailing slash) with a descriptive Spanish anchor of at least three words that is not a generic anchor ("aquí", "este enlace", "más información", "pincha", "haz clic"). The body SHALL also link the Google Maps guide `/blog/como-aparecer-en-google-maps-negocio-sevilla/` inside running text.

#### Scenario: Hub link present

- **WHEN** the intent test reads the naming section and the ones after it
- **THEN** it finds a Markdown link to `/seo-local-sevilla/` whose anchor has at least three words and is not generic
- **AND** the body contains a Markdown link to `/blog/como-aparecer-en-google-maps-negocio-sevilla/`

### Requirement: No heading targets another page's keyword

The title, H1 and every `## ` and `### ` heading of the post SHALL NOT contain, after `normaliseTerm`, any keyword of `keywordOwners` (for example "seo local sevilla", "como aparecer en google maps", "posicionamiento web sevilla").

#### Scenario: Owned terms kept out of headings

- **WHEN** the intent test normalises the title and every heading and compares them with every `keywordOwners` term
- **THEN** none contains an owned term

### Requirement: The post never promises positions, calls or clients

No sentence SHALL promise a position, a number of calls, visits or clients, or a guaranteed result (PRODUCT.md, invariant "No promised rankings"); every sentence with "garantiz" SHALL be negated.

#### Scenario: Promise fails

- **WHEN** a sentence matches "garantiz", "primer(a)? (puesto|posición|resultado)", "top 3", or a future form ("conseguirás", "tendrás", "recibirás", "vas a tener/conseguir/recibir") together with "clientes", "llamadas", "visitas" or "posición", without "no", "ninguna", "ningún", "nadie", "nada" or "sin"
- **THEN** the intent test fails listing that sentence

### Requirement: Every figure carries a source

Every number in the body other than list markers, years and headings SHALL sit in a sentence or list item that links its source, and the approved outline SHALL list that source with its consultation date. No case, client or result SHALL be invented.

#### Scenario: Figure without source

- **WHEN** the intent test finds a sentence with a digit that is not a list marker or a year
- **THEN** the sentence contains a Markdown link, otherwise the test fails listing it

### Requirement: The example is hypothetical and local

The post SHALL have exactly one H2 whose lead names one Seville neighbourhood and says it is an example ("Pongamos", "ejemplo" or "ilustrativo"), and the body SHALL name at most two distinct Seville neighbourhoods (no lists of place names).

#### Scenario: Example present

- **WHEN** the intent test reads the H2 leads and the body
- **THEN** exactly one lead names a neighbourhood with an example marker, and at most two distinct neighbourhoods appear in the body

### Requirement: The FAQ closes the post

The post SHALL end with `## Preguntas frecuentes`, holding at least three `### ` questions ending in "?" taken from the People Also Ask recorded in the approved outline, as plain headings and paragraphs (no `<details>`). The body SHALL add no booking block or second CTA (the layout renders the booking link).

#### Scenario: FAQ present

- **WHEN** the intent test reads the body
- **THEN** the last H2 is "Preguntas frecuentes", it holds at least three H3 ending in "?", and the body contains no `<details>`

#### Scenario: No measured sample

- **WHEN** fewer than three relevant Spanish PAA questions were measured
- **THEN** the FAQ uses the three questions of the story (Google, 2026-11-29) recorded in `tema.md`, and none is invented

### Requirement: The post stays a draft until the owner publishes

The post SHALL be created by `scripts/blog-scaffold.mjs` with `draft: true`, a cover `como-conseguir-mas-clientes-negocio-sevilla.jpg` (16:9, at least 1280 px, within the `check-seo-25` guard, Spanish alt of 5 to 20 words, sourced entry in `src/assets/blog/credits.json`) and no `updatedDate`; no agent SHALL set `draft: false`.

#### Scenario: Draft only

- **WHEN** the intent test reads the frontmatter
- **THEN** `draft` is `true`, `cover` is the post's own file and `updatedDate` is absent

#### Scenario: Cover checks

- **WHEN** `node --test tests/blog-covers-content.test.js` runs
- **THEN** the post cover passes the ratio, width, alt and credits tests and `esquema.md` records `- Portada: como-conseguir-mas-clientes-negocio-sevilla.jpg | alt: <texto> | aprobada (<date>)`
