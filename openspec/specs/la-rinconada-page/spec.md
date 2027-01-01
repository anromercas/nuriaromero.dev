# la-rinconada-page Specification

## Purpose
Defines the La Rinconada municipality page (`/diseno-web-seo-la-rinconada/`): the owner-approved copy it publishes, how it is listed and described to search engines and AI assistants, and which searches it owns.

## Requirements

### Requirement: The page publishes the owner-approved copy

`/diseno-web-seo-la-rinconada/` SHALL publish every heading, paragraph, list item, question and answer of the copy block of `docs/page-copy/la-rinconada.md`, in order, with the title and description of that document, and SHALL publish none of its lines marked «Opcional». It SHALL have exactly one H1, naming La Rinconada, and a button that books the first call. One-time prices 149 € and 399 € SHALL carry «+ IVA».

#### Scenario: Approved copy on the page

- **WHEN** the visible text of the built page is compared with the copy block without its optional lines
- **THEN** every line of the copy is on the page in the same order, and no «Opcional» line or square-bracket placeholder is

#### Scenario: One H1 and a booking button

- **WHEN** the built page is read
- **THEN** it has one `h1`, «Diseño web y SEO en La Rinconada», and a button «Reservar una llamada» that opens the booking calendar

#### Scenario: VAT next to the one-time prices

- **WHEN** the title, the description, the price paragraph and the two web plans are read
- **THEN** every «149 €» and «399 €» in them is followed by «+ IVA»

### Requirement: Prices, address and phone come from the site data

The amounts, address and phone of the page SHALL be read from the site data sources, so they equal those of the rest of the site, even where other pages do not yet say «+ IVA».

#### Scenario: Same figures as the rest of the site

- **WHEN** the amounts, address and phone of the page are compared with `disenoWeb` and `seoLocal` pricing tiers and with `SITE`
- **THEN** they are the same values and none is typed as a literal in the page or its data

### Requirement: The page is indexable and listed

The page SHALL be indexable, declare itself canonical, appear in the sitemap, and be listed in `/ai/summary.json`, `/ai/faq.json` and `llms.txt`.

#### Scenario: Indexable and canonical

- **WHEN** the built page and the sitemap are read
- **THEN** the page has no `noindex`, its canonical is its own URL with the trailing slash and the sitemap lists that URL

#### Scenario: Listed for AI assistants

- **WHEN** `/ai/summary.json`, `/ai/faq.json` and `llms.txt` are read
- **THEN** summary.json holds the page with its description, starting price and four plans, faq.json holds its five questions and answers, and `llms.txt` links it with prices that exist in the data

### Requirement: Structured data says only what the page shows

The page SHALL publish Service, FAQPage and BreadcrumbList structured data whose names, questions, answers and prices are visible on the page. The Service SHALL declare La Rinconada and San José de la Rinconada as area served and one offer per plan with its billing: one-time for the web plans, monthly for the local SEO plans. The structured data of other pages SHALL NOT change.

#### Scenario: Valid and visible

- **WHEN** the JSON-LD of the built page is parsed
- **THEN** it holds one Service, one FAQPage equal to the visible questions and answers, and one BreadcrumbList with trailing-slash URLs

#### Scenario: Area served

- **WHEN** the `areaServed` of the Service is read
- **THEN** it names exactly «La Rinconada» and «San José de la Rinconada»

#### Scenario: Each price with its billing

- **WHEN** the four offers are read
- **THEN** 149 and 399 are one-time offers with no billing unit, 300 and 500 are monthly offers with unit `MON`, and all four declare that VAT is not included

#### Scenario: Other pages unchanged

- **WHEN** the Service offers and area served of `/seo-local-sevilla/` and `/diseno-web-sevilla/` are built before and after the change
- **THEN** they are identical

### Requirement: The page reflows and works with the keyboard

The page SHALL have no horizontal page scroll at 320 and 375 px, also with text at 200 %, and every control SHALL be usable with the keyboard.

#### Scenario: Narrow screen with large text

- **WHEN** the page is opened at 320 and 375 px with text at 100 % and 200 %, also with its questions open
- **THEN** the page is not wider than the viewport and every link, question and button takes focus with visible focus

### Requirement: The page owns only its two tracked searches

Only «diseño web la rinconada» and «seo la rinconada» SHALL be assigned to the page in the keyword ownership registry. San José de la Rinconada searches are covered by the copy and add no tracked query. The page SHALL NOT target «consultor SEO» or «consultora SEO» in its title or headings.

#### Scenario: Two owned searches, no new paid query

- **WHEN** `keywordOwners` and `seo.rankTracking.keywords` are compared
- **THEN** the page owns exactly those two searches, both already tracked for it, and the list of tracked searches is unchanged

#### Scenario: Consultant searches stay on the Seville page

- **WHEN** the title, H1 and H2 of the built page are read
- **THEN** none contains «consultor SEO», «consultora SEO» or a search owned by another page

### Requirement: The first delivery waits for its date and is recorded

The change that first publishes the page SHALL NOT reach the branch that is published daily without the owner's approval of the copy, nor before 2027-01-14. Its follow-up SHALL record the starting position and the publication day.

#### Scenario: Held until approved and dated

- **WHEN** the pull request is ready before 2027-01-14
- **THEN** it is not merged into `develop` until that day, and the copy document states the owner's approval

#### Scenario: Tracking table holds the starting position

- **WHEN** the owner reads the La Rinconada table of `docs/seo-audit/measurement-seo.md` after the change
- **THEN** no row says «pendiente de publicar» and the three searches show the starting position measured on 2027-01-01

#### Scenario: Publication day recorded

- **WHEN** the page reaches production
- **THEN** NRD-329 and NRD-796 hold the publication day and NRD-748 has its «Not before» 42 days later

#### Scenario: Tests and SEO checks pass

- **WHEN** `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist` and `pnpm check:reflow:dist` run on the branch
- **THEN** all pass
