# web-price-guide-post Specification

## Purpose

Defines what the web prices guide `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/` guarantees as the owner of the term `cuanto cuesta una pagina web en sevilla`: the term in title, H1 and description, direct answers that open each section, no price figure while the published price lives only on `/diseno-web-sevilla/`, a pointer to that page, a real update date, and measured SERP and competitor evidence behind any content change.

## Requirements

### Requirement: The guide works its registered term

The post `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/` SHALL keep its title and H1 working `cuanto cuesta una pagina web en sevilla` and SHALL have a meta description of at most 160 characters that also works the term. Its `intentMatrix` signals (title, description, H1 and the content headings "Qué debo revisar en una propuesta económica" and "Qué preguntas debo hacer antes de contratar") SHALL appear in the built post.

#### Scenario: Term in title, H1 and description

- **WHEN** the intent test reads the post frontmatter
- **THEN** the normalised title and description each contain "cuanto cuesta una pagina web" and "sevilla", and the description has at most 160 characters and contains the row's `descriptionSignal`
- **AND** the test fails on the description published before this change

#### Scenario: Intent signals in the built post

- **WHEN** the intent check runs on the built site
- **THEN** the post title, description, H1 and both content headings contain their signals

### Requirement: Every section opens with a direct answer

Each H2 section of the post SHALL open with a paragraph (not a list or table) of one or two sentences and 15 to 45 words that answers the heading's question on its own.

#### Scenario: Leads measured on the Markdown

- **WHEN** the intent test reads each H2 section of the post
- **THEN** its first block is a paragraph of one or two sentences and 15 to 45 words
- **AND** the test fails on the post published before this change

### Requirement: New sections close a measured gap

The post SHALL have at most ten H2 sections. A new H2 SHALL be added only for a subtopic listed as a gap or a People Also Ask question in the dated sources of the approved outline (`seo/contenido/cuanto-cuesta-una-pagina-web-en-sevilla/esquema.md`) and not answered by the post; no section SHALL be added to reach a word count.

#### Scenario: Gap section added

- **WHEN** a new H2 appears in the post
- **THEN** its subtopic is named in the approved outline's `## Estructura` and backed by a dated item of its `## Fuentes`, and the intent test counts at most ten H2 sections

#### Scenario: No measured sample

- **WHEN** the SERP and People Also Ask could not be measured for the revision
- **THEN** no new H2 section is added and the outline records the figures as "sin dato" with their reason

### Requirement: The guide links to its hub and makes no promise

The post body SHALL keep a contextual link to `/diseno-web-sevilla/` with the trailing slash, the reciprocal pair with `/diseno-web-sevilla/` SHALL hold, and every sentence that mentions a guarantee SHALL be negated.

#### Scenario: Hub link and pair

- **WHEN** the intent test reads the post and the link map
- **THEN** the body links to exactly `/diseno-web-sevilla/` and the pair holds in both directions

#### Scenario: Guarantees only in negative form

- **WHEN** the intent test scans each sentence of the body containing "garantiz"
- **THEN** the sentence also contains a negation ("no", "ninguna", "ningún", "nadie" or "sin")

### Requirement: The update date reflects the real content change

The post SHALL carry an `updatedDate` equal to the date of the commit that changes its content, not earlier than `pubDate` and not later than the build date; the "Actualizado el" label, `Article.dateModified` and the sitemap `lastmod` SHALL show it.

#### Scenario: Update date set and coherent

- **WHEN** the intent test reads the frontmatter
- **THEN** `updatedDate` exists, is on or after `pubDate` and is not in the future

#### Scenario: Built dates agree

- **WHEN** the freshness check runs on the built post
- **THEN** the "Actualizado el" `time` element, `Article.dateModified` and the sitemap `lastmod` carry the same date

### Requirement: The edit is backed by recorded evidence

Before the content changes, `seo/contenido/cuanto-cuesta-una-pagina-web-en-sevilla/tema.md` and `esquema.md` SHALL be committed and approved by the owner, holding the measured volume of `cuanto cuesta una pagina web en sevilla` with source and date, the People Also Ask questions and the dated sources of every figure; figures that could not be measured SHALL be recorded as "sin dato" with their reason.

#### Scenario: Evidence committed first

- **WHEN** the change reaches review
- **THEN** `tema.md` and `esquema.md` carry `Estado: aprobado (<date>)` and `- Modo: revisión`, and were committed before the content commit

### Requirement: CWV are measured before and after the edit

The CWV record SHALL hold the median of three Lighthouse mobile runs of the post before the content change and after it.

#### Scenario: CWV before and after

- **WHEN** the change reaches review
- **THEN** the CWV record shows LCP, CLS, TBT and the LCP element of the post before and after the change

### Requirement: The guide answers with my published web design rates

The post's opening paragraph and the lead paragraph of its "Respuesta corta" section SHALL answer the price question with the "desde" price of every tier of `disenoWeb.pricing.tiers`, presented as "mis tarifas" and never as a market price, and SHALL state the date the rates are current as the long Spanish form of the post's `updatedDate`.

#### Scenario: Price answer first

- **WHEN** the intent test reads the opening paragraph of the body and the lead paragraph of "Respuesta corta"
- **THEN** each contains "mis tarifas", the `from` value of every tier of `disenoWeb.pricing.tiers` and the long Spanish form of `updatedDate` (for example "19 de noviembre de 2026")
- **AND** the "Respuesta corta" lead still passes the direct-answer rule (one paragraph, one or two sentences, 15 to 45 words)
- **AND** the test fails on the post published before this change

### Requirement: The short answer holds a rates table and no contradiction

Directly after its lead paragraph, the "Respuesta corta" section SHALL hold a Markdown table with one row per tier of `disenoWeb.pricing.tiers` in source order and the columns tier name, "Desde <from>" and what it includes. The post SHALL NOT contain a sentence claiming that it gives no figures unless the sentence limits the claim to market figures ("cifras de mercado").

#### Scenario: Rates table

- **WHEN** the intent test parses the first Markdown table of the "Respuesta corta" section
- **THEN** it has one data row per tier, in the order of `disenoWeb.pricing.tiers`, whose cells are the tier `name`, `Desde <from>` and the tier `includes` joined with "; "
- **AND** its delimiter row right-aligns the price column and no other column

#### Scenario: No contradiction with the table

- **WHEN** the intent test scans the sentences of the body that say "no da", "no doy" or "no hay" followed by "cifra" or "cifras"
- **THEN** every such sentence contains "de mercado"

#### Scenario: Table readable on a phone

- **WHEN** QA opens the built post at 375 px
- **THEN** the rates table is readable without horizontal page overflow and the "Respuesta corta" heading, lead and table appear in that order
- **AND** each price cell ("Desde 149 €", "Desde 399 €") stays on one line while the name and "Qué incluye" cells wrap

#### Scenario: Table never overflows the page

- **WHEN** QA opens the built post at 320 px with text at 200 %
- **THEN** the page has no horizontal scroll caused by the table; the table scrolls horizontally inside a keyboard-focusable region named after its section, and each price cell stays on one line

#### Scenario: Right-aligned table cells do not wrap

- **WHEN** a post table has a right-aligned column (`---:`), rendered as `th`/`td` with `align="right"`
- **THEN** `src/layouts/BlogPostLayout.astro` applies `white-space: nowrap` to those cells only, so tables without aligned columns keep wrapping in every cell
- **AND** such a table is wrapped in a horizontally scrollable `div.table-scroll` region; tables without aligned columns are not wrapped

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

### Requirement: The meta description gives my published starting rates

The post's meta description SHALL state "desde" followed by the `from` value of every tier of `disenoWeb.pricing.tiers`, naming the landing and the web of up to 5 pages, SHALL keep the row's `descriptionSignal` within 160 characters, SHALL contain no other euro amount and SHALL promise no position or result. The post's line in `public/llms.txt` SHALL state the same starting prices.

#### Scenario: Rates in the description

- **WHEN** the intent test reads the post frontmatter
- **THEN** the description contains "desde 149 €" and "desde 399 €", contains "Cuánto cuesta una página web en Sevilla", has at most 160 characters and matches no promise of positions or results
- **AND** the test fails on the description published before this change

#### Scenario: Drift between description and source fails

- **WHEN** a tier `from` of `disenoWeb.pricing.tiers` differs from the prices in the description, or the description holds a euro amount that is not a tier `from`
- **THEN** `node --test tests/price-post-intent.test.js` fails naming the differing amount, and the existing table test fails too when the body table no longer matches the tiers

#### Scenario: Title, date and body unchanged

- **WHEN** the revised post is compared with the published one
- **THEN** the title is still "¿Cuánto cuesta una página web en Sevilla? Qué influye en el precio", `updatedDate` is still 2026-12-03, and the regenerated post baseline differs from the previous one only in the post's description fields

#### Scenario: llms.txt entry gives the same rates

- **WHEN** the intent test reads the line of `public/llms.txt` that links the post
- **THEN** it contains "desde " followed by the `from` value of every tier of `disenoWeb.pricing.tiers`

#### Scenario: The owner approves the revision

- **WHEN** the PR that changes the post runs `verify`
- **THEN** the publish approval guard lists the post with reason `revised` and `verify` fails until the owner applies the `publish-approved` label, so the PR is not merged without her approval

#### Scenario: All checks pass

- **WHEN** `node --test tests/*.test.js`, `pnpm build` and `pnpm check:seo:dist` run after the baseline is regenerated
- **THEN** all pass
