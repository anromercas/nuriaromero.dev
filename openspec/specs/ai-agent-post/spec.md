# ai-agent-post Specification

## Purpose
Defines what the post `/blog/que-es-un-agente-de-ia/` guarantees to an owner of a small business: what an AI agent is in plain language, what it can and must not do, what it costs with the published price only, a link to the service page without competing with it, and publication only with every approval of the owner.

## Requirements

### Requirement: The topic is approved with its measured demand

`seo/contenido/que-es-un-agente-de-ia/tema.md` SHALL give the main search «agente de ia para empresas», its volume, source and date. When it has not been measured again it SHALL say so. The outline SHALL NOT be written before the owner approves the topic, and she MAY discard it.

#### Scenario: Last saved measurement with its notice

- **WHEN** the owner receives the topic and no new measurement was approved
- **THEN** `tema.md` says 110 searches a month in Spain, DataForSEO Labs, called 2026-12-12 with data of 2026-11-15, and that the measurement has not been repeated

#### Scenario: Topic discarded

- **WHEN** the owner discards the topic
- **THEN** no outline, cover or post is written, and the calendar follows its rule for a dropped post

### Requirement: The post defines an AI agent and its limits

The first paragraph SHALL say what an AI agent is in business language, before any H2, and the first H2 SHALL be «Respuesta corta». The post SHALL give examples of answering customers, booking and taking orders, and SHALL say what an agent must not do without supervision. It SHALL NOT tell a client case; examples SHALL be presented as hypothetical.

#### Scenario: Definition first

- **WHEN** the intent test reads the first paragraph of the body
- **THEN** it contains "agente de IA", passes `isDirectAnswer` (1 or 2 sentences, 15 to 45 words) and has no term such as "LLM", "API" or "prompt"
- **AND** the first H2 is «Respuesta corta» and its opening paragraph passes `isDirectAnswer`

#### Scenario: Examples and limits present

- **WHEN** the intent test reads the sections
- **THEN** the examples section names answering, booking and orders, and another H2 section covers what the agent must not do without a person, with at least three items

### Requirement: Only the published price, and third-party figures with source and date

An own price in the post SHALL be `AI_FROM` of `src/data/services.ts`, followed by "+ IVA" (owner decision of 2026-12-29, NRD-793) and presented as the starting price of a chatbot as on `/inteligencia-artificial/`; the post SHALL say that an agent is quoted per case. A price or time of a third party SHALL be in a line with a link to its source and its date. The title and the description SHALL carry no price.

#### Scenario: Price drift fails

- **WHEN** `AI_FROM` changes and the post does not
- **THEN** the intent test fails

#### Scenario: Unsourced figure fails

- **WHEN** a line of the post has a euro amount other than `AI_FROM`, or a time in days, weeks or months other than the pilot time published on the service page, and lacks a link or a date
- **THEN** the intent test fails and shows the line

### Requirement: The post does not compete with the service page

The title and headings SHALL NOT contain a term of `keywordOwners` nor repeat a question of the FAQ of `/inteligencia-artificial/`. The post SHALL NOT be added to `keywordOwners` nor to `seo.rankTracking.keywords`.

#### Scenario: Title and headings clear

- **WHEN** the intent test normalises the title and every heading
- **THEN** none contains an owned term or equals a FAQ question of the service page, and neither registry has a row for the post

### Requirement: The post and the service page link to each other only once published

While the post is a draft no page SHALL link to it. Once published, the post and `/inteligencia-artificial/` SHALL link to each other with descriptive anchors.

#### Scenario: Draft not linked

- **WHEN** the post has `draft: true`
- **THEN** no row of `internalLinksBySource` points to it and `llms.txt` and the sitemap do not list it

#### Scenario: Both links on the built pages

- **WHEN** the post is published and the site is built
- **THEN** `/inteligencia-artificial/` links to the post before its conversion link, the post links to `/inteligencia-artificial/` in its text and in its related links, and check-seo-06 finds the registered anchors inside `<main>`

### Requirement: The service page stays within its text budget

With the link to the post, `/inteligencia-artificial/` SHALL stay between 750 and 850 visible words, also in production, where the Google rating adds five words that a build without the reviews key does not have. Text cut to make room SHALL NOT change the price, the services, the headings or the FAQ, and the owner SHALL see the text before and after at "Aprobación 5 (publicación)".

#### Scenario: Room for the rating in production

- **WHEN** the page is built without the Google reviews key
- **THEN** `mainWordCount` gives at most 845 words

#### Scenario: Cut shown to the owner

- **WHEN** the publication PR is opened
- **THEN** its body shows each changed sentence before and after, and the diff of the page touches no price, service, heading or FAQ

### Requirement: The post is published like the other posts

Once published, the post SHALL carry valid `Article` and `BreadcrumbList` structured data and no `FAQPage`, because the blog layout emits none; its cover SHALL have alternative text and a credits entry; and the post SHALL be in the sitemap and have a line in `public/llms.txt`.

#### Scenario: Structured data, cover, sitemap and llms.txt

- **WHEN** `pnpm build` and `pnpm check:seo:dist` run after publication
- **THEN** the baseline entry of the post has only `Article` and `BreadcrumbList`, the cover test passes, the sitemap lists the post and `llms.txt` has one line with its absolute URL and no price

### Requirement: The post speaks to the reader and promises nothing

The post SHALL be in Spanish, address the reader as tú, and promise no result, ranking or recommendation by an AI assistant.

#### Scenario: Promise or usted fails

- **WHEN** the intent test reads the body and the description
- **THEN** it fails on "usted", on an unnegated "garantiz", on a promised number of clients, sales or savings, and on a sentence saying that an AI will recommend the business

### Requirement: Nothing is published without the five approvals

The post SHALL stay `draft: true` until the topic, outline, cover and draft are approved and the owner publishes it herself with the label `publish-approved`. No agent SHALL change `draft` or add the label.

#### Scenario: Missing approval in the files

- **WHEN** the post has no `draft: true` and `tema.md` or `esquema.md` is not `aprobado (<date>)`, or the `- Portada:` field does not end in `aprobada (<date>)`
- **THEN** the intent test fails and names the missing approval

#### Scenario: Missing label

- **WHEN** a PR publishes the post without the label `publish-approved`
- **THEN** the publish guard of CI fails and the post is not merged

#### Scenario: Approval still listed as pending in the calendar

- **WHEN** the post has no `draft: true` and the entry of its date in `seo/contenido/calendario.md` still lists an approval other than Aprobación 5 (for example Aprobación 4) under «Último día de cada aprobación pendiente»
- **THEN** the intent test fails and names the approval that is still listed
