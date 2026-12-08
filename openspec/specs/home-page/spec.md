# home-page Specification

## Purpose
Defines what the home page `/` shows and guarantees: the owned "consultor seo sevilla" placement, the template section order from `/seo-local-sevilla/`, a short text budget, a FAQ built only from sourced questions and mirrored in FAQPage, and honest proof.

## Requirements

### Requirement: The home keeps its owned keyword placement

The home SHALL keep "consultor SEO Sevilla" in the title and the single H1, and in the first paragraph of the hero, and MUST NOT use a term owned by another page ("agencia seo sevilla", "seo local sevilla", "posicionamiento web sevilla", "diseño web sevilla" and the rest of `keywordOwners`) in the title, H1 or any H2.

#### Scenario: Owned term in title and H1

- **WHEN** the home is built
- **THEN** the title and the only H1 contain "consultor SEO" and "Sevilla", and the hero subtitle contains "consultor SEO en Sevilla"

#### Scenario: No term owned by another page in headings

- **WHEN** the keyword ownership check runs on the built home
- **THEN** no title, H1 or H2 of the home targets a term owned by another page

### Requirement: The home follows the template section order

The home SHALL render, in this order: hero with a drawn illustration and the booking button, proof strip, bento with one tile per service, process timeline with the owner's real portrait, real proof followed by the "consultor or agency" comparison, FAQ, related links, closing band and NAP; it MUST NOT render a plans section and SHALL link to the plans of `/seo-local-sevilla/` instead.

#### Scenario: Sections in reference order

- **WHEN** the built home `<main>` is read top to bottom
- **THEN** the sections appear in the order above and each opens with a sentence-case keyword heading followed by a display title with one serif accent phrase

#### Scenario: No plans on the home

- **WHEN** the built home is inspected
- **THEN** it shows no plan cards and contains a link to `/seo-local-sevilla/` from the plans-related copy

#### Scenario: Niche pages stay linked from the home

- **WHEN** the site-architecture check reads the built home `<main>`
- **THEN** it finds a trailing-slash link to each of the four niche pages (`/web-para-restaurantes-sevilla/`, `/web-para-clinicas-sevilla/`, `/web-para-comercios-sevilla/`, `/web-para-abogados-gestorias-sevilla/`) in the related links

### Requirement: Each service tile links to its owner page

The bento SHALL show one tile per public service page listed in `services` except the parked niche service, each with one sentence and a link to that service's route in trailing-slash form.

#### Scenario: Service tiles

- **WHEN** the bento is rendered
- **THEN** every tile has a title, one sentence, a single-stroke illustration and a link whose href is the service route ending in `/`

### Requirement: The home stays within its text budget

The visible words in the home `<main>` SHALL be between 900 and 1,100, measured with the same method as the current figure.

#### Scenario: Word budget

- **WHEN** the template page check measures the built home
- **THEN** the visible word count of `<main>` is at least 900 and at most 1,100

### Requirement: The FAQ uses only sourced questions and matches FAQPage

The home FAQ SHALL contain 6 to 8 questions taken from the eight sourced questions in NRD-164 and the two of the SEO report of 2026-12-07 (what the monthly fee includes; whether there is a separate setup or a minimum term), natural rewording allowed. Each answer SHALL give the direct answer in its first two sentences, and the FAQPage structured data SHALL list exactly the visible questions in the same order.

#### Scenario: FAQ equals FAQPage

- **WHEN** the template page check compares the visible FAQ with the FAQPage of the built home
- **THEN** both list the same questions in the same order and there are between 6 and 8

#### Scenario: Price questions use published plans

- **WHEN** a visible answer talks about what SEO costs
- **THEN** it states the published Plan Local and Local Pro monthly prices with VAT not included, taken from site data, and links to `/seo-local-sevilla/`, and no competitor rate is shown

#### Scenario: Honest answer about the best consultant

- **WHEN** the question about the best SEO consultant is included
- **THEN** the answer explains what to look at when choosing one and never claims that Nuria is the best

#### Scenario: Monthly fee question

- **WHEN** the home FAQ is read
- **THEN** it holds a question about what the monthly local SEO fee includes, whose answer has at most 30 words and links to `/seo-local-sevilla/` for the plan details

#### Scenario: Permanence answer shared with the local SEO page

- **WHEN** the home FAQ is read
- **THEN** it holds "¿Hay una puesta en marcha separada o una permanencia?" answered "No se cobra una puesta en marcha independiente. Los planes se facturan mes a mes y las condiciones publicadas no establecen una permanencia contractual."
- **AND** the entry is the same data object `/seo-local-sevilla/` shows, not a second hand-written copy

#### Scenario: Current and new questions

- **WHEN** the questions of the home FAQ are counted
- **THEN** there are exactly 8: the 6 published before this change and the 2 new ones

#### Scenario: New answers fit the home budget

- **WHEN** the built home is checked
- **THEN** its title and H1 are unchanged, its visible `<main>` has 900 to 1,100 words and at most 14 words containing "Sevilla", the two new answers contain no "Sevilla", and no FAQ answer promises positions or results

#### Scenario: No copy of the local SEO plans

- **WHEN** the new monthly fee answer is compared with the plan lists of `/seo-local-sevilla/` and the keyword registry is read
- **THEN** the answer contains none of the plans' list items verbatim, and "seo local sevilla" is still owned by `/seo-local-sevilla/`

### Requirement: Proof on the home is real

The home SHALL show only figures and reviews that are real and sourced (the live Google rating and review, facts already published in site data, real client projects), SHALL omit a proof cell when its data is absent, and MUST NOT promise rankings, traffic, leads or AI recommendations.

#### Scenario: Reviews unavailable at build time

- **WHEN** the Google reviews data is unavailable during the build
- **THEN** the rating cell, the review quote and the reviews structured data are omitted and the page still builds

#### Scenario: Illustrations labelled

- **WHEN** an illustration depicts a hypothetical listing or result
- **THEN** it is captioned "Ejemplo ilustrativo"

### Requirement: The home keeps its primary CTA markers

The hero SHALL keep the booking CTA as the primary action with the markers the build-time hero check relies on, and the hero section SHALL stay excluded from the scroll reveal animation.

#### Scenario: Hero markers present

- **WHEN** the hero check runs on the built home
- **THEN** it finds the hero marker, the primary CTA marker and a booking link to the official schedule

### Requirement: The home caps repetitions of the city name

The visible text of the home's `<main>`, excluding the live Google review, SHALL contain "sevilla" (case- and accent-insensitive, counted per word) at most 14 times. The protected occurrences SHALL stay: the H1 and hero subtitle "consultor SEO en Sevilla", the owner-page anchors, the restaurant niche anchor, the real project titles, the quoted real keyword and the NAP address. Replacements SHALL be true (no area without real work) and in Spanish with `tú`.

#### Scenario: Count over the cap fails the build check

- **WHEN** the built home has more than 14 occurrences of "sevilla" in its visible `<main>` text
- **THEN** the template contract check fails naming the route, the term, the count and the cap

#### Scenario: Live review does not count

- **WHEN** the live Google review quote contains "Sevilla"
- **THEN** that occurrence is not counted, because the review block is excluded like in the word budget

#### Scenario: Protected occurrences remain

- **WHEN** the home is built after this change
- **THEN** the H1, the hero subtitle, the anchors to `/seo-local-sevilla/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/` and `/web-para-restaurantes-sevilla/`, both real project titles, the quoted keyword "administradores de fincas en sevilla" and the NAP address still contain "Sevilla"

#### Scenario: Count after NRD-245

- **WHEN** NRD-245's direct answers are on the home
- **THEN** any "Sevilla" they contain counts toward the same cap of 14

### Requirement: The home reviews structured data mirrors the visible proof

With Google review data, the home SHALL emit one reviews node on the shared business `@id` whose `aggregateRating` matches the visible rating stat, and whose `review` holds at most one `Review`: the quoted review, with the same author, text and rating, chosen by the same rule as the quote. It MUST NOT declare any other review. Without review data, the home SHALL emit no reviews JSON-LD.

#### Scenario: Production build with several reviews

- **WHEN** a production build receives review data with a 4.8 rating, 7 ratings and two reviews, and the home quotes the first review
- **THEN** the home JSON-LD has one node with `aggregateRating` `ratingValue` 4.8 and `reviewCount` 7, the visible stat reads "4,8 en Google" and "7 opiniones", and the node's `review` holds exactly one `Review` whose author, text and rating equal the quoted review

#### Scenario: The second review is not declared

- **WHEN** the same build renders the home
- **THEN** the text of the second review appears neither in the home JSON-LD nor in the home HTML

#### Scenario: Review data without a quotable review

- **WHEN** the review data has a rating but no review to quote
- **THEN** the reviews node carries `aggregateRating` and no `review` key

#### Scenario: No review data

- **WHEN** the build has no Google review data
- **THEN** the home emits no node with `aggregateRating` or `Review`, and shows no rating stat and no review quote

### Requirement: The reviews check passes when the JSON-LD declares only what is visible

`scripts/check-google-reviews.mjs <html>` SHALL exit 0 when every declared `aggregateRating` and `Review` matches the visible rating stat and a visible quote (author, text and rating, after decoding HTML entities and collapsing whitespace), and when the page has JSON-LD without any `aggregateRating` or `Review`. It SHALL NOT depend on the copy of a removed component.

#### Scenario: Production home agrees

- **WHEN** the check runs on the home of the production build with stub reviews
- **THEN** it exits 0

#### Scenario: Quote text with escaped characters

- **WHEN** the quoted review text contains quotes, an apostrophe and an ampersand, escaped as HTML entities in the page and plain in the JSON-LD
- **THEN** it exits 0

#### Scenario: Non-production build

- **WHEN** the check runs on a home built without review data
- **THEN** it exits 0

### Requirement: The reviews check fails when the JSON-LD and the page disagree

The check SHALL exit 1 with a line starting `GOOGLE-REVIEWS:` when the page has no JSON-LD, when more than one node carries `aggregateRating`, when the visible rating stat is missing or shows another average or count, when a `Review` matches no visible quote, or when there are more `Review` entries than visible quotes.

#### Scenario: A not-visible review is declared

- **WHEN** the check runs on a copy of the production home whose JSON-LD `review` array also holds the second, not-quoted review
- **THEN** it exits 1 and the message says the review is not visible on the page

#### Scenario: Rating mismatch

- **WHEN** the JSON-LD `ratingValue` is 4.5 and the visible stat reads "4,8 en Google"
- **THEN** it exits 1 naming both values

#### Scenario: Page without JSON-LD

- **WHEN** the page has no JSON-LD block
- **THEN** it exits 1 with `GOOGLE-REVIEWS: no JSON-LD found`
