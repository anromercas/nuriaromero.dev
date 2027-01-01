# diseno-web-page Specification

## Purpose
Defines what `/diseno-web-sevilla/` shows and guarantees: the owned "diseño web sevilla" placement, the template section order from `/seo-local-sevilla/`, a short text budget, a FAQ built only from sourced questions and mirrored in FAQPage, Service offers equal to the visible plans, only already-published prices, the support month in both plans and no promised editing panel.

## Requirements

### Requirement: The page keeps its owned keyword placement

`/diseno-web-sevilla/` SHALL keep "diseño web Sevilla" in the title and in the single H1, and MUST NOT use a term owned by another page in the title, H1 or any H2; "cuánto cuesta una página web en Sevilla" (owned by the price guide) MAY appear only in body copy or FAQ answers.

#### Scenario: Owned term kept

- **WHEN** the page is built
- **THEN** the title and the only H1 contain "Diseño web Sevilla"

#### Scenario: Price-guide term stays out of headings

- **WHEN** the keyword ownership check runs on the built page
- **THEN** no title, H1 or H2 targets "cuanto cuesta una pagina web en sevilla" or any other term owned by another page

### Requirement: The page follows the template section order

The page SHALL render, in this order: hero; proof strip; starting points; bento of what the website includes; the programmer section; process timeline with the byline; web types; real client sites; the "freelance, studio or agency" comparison; zones; plans; FAQ; related links; closing band and NAP. No two consecutive sections SHALL present their content with the same list form.

#### Scenario: Sections in reference order

- **WHEN** the built page `<main>` is read top to bottom
- **THEN** the sections appear in the order above, each opening with a sentence-case keyword heading followed by a display title with one serif accent phrase
- **AND** the hero holds a drawn web illustration, the booking button and a secondary link to the prices, and every bento tile has one sentence

#### Scenario: Legacy blocks removed

- **WHEN** the built page is inspected
- **THEN** it contains no legacy benefits grid, process list, pricing card, FAQ or CTA block and no glyph icons

#### Scenario: No two consecutive sections share a list form

- **WHEN** the sections are read top to bottom and each is classed by its list form (bullets, numbered steps, cards or zone chips: bullet rows for starting points, programmer section, web types and comparison; cards for the bento, the real client sites and the plans; numbered steps for the process; zone chips for the zones)
- **THEN** no section has the same list form as the one before it, including process to web types and comparison to zones to plans

### Requirement: The page stays within its text budget

The visible words in the page `<main>` SHALL be between 1,850 and 2,150, measured with the method of the template page check (`scripts/lib/template-pages.mjs`).

#### Scenario: Word budget

- **WHEN** the template page check measures the built page
- **THEN** the visible word count of `<main>` is at least 1,850 and at most 2,150

### Requirement: Plans show only already-published prices

The plans SHALL be the landing and the full website with the prices already published in site data, the full website marked as recommended. The page MUST NOT publish any new price, price range or competitor figure while decision S-2026-11-13-1 is open. The only other price it MAY show is the online store starting price from the store offer source, always as a «desde» price followed by the store's final-price note.

#### Scenario: Plan prices from data

- **WHEN** the plans section renders
- **THEN** it shows exactly two plans with the prices from site data ("desde 149 €" and "desde 399 €") and the full website carries the "Recomendado" badge

#### Scenario: No market or competitor figures

- **WHEN** the visible text is checked
- **THEN** it contains no price other than those published in site data and no market range such as "entre 500 y 3.000 €"

#### Scenario: Store mention reads the store offer source

- **WHEN** the full-website plan note is rendered
- **THEN** it gives the store starting price from the store offer source, mentions the store page, and does not mention a panel
- **AND** this note and the «Tienda online» web type are the only places that show the store price

#### Scenario: Store web type shows its starting price

- **WHEN** the «Tienda online» item of the web types section is read
- **THEN** it shows «Desde» followed by `STORE_FROM`, the same starting price `/tienda-online-sevilla/` shows, and a concrete sentence about selling online instead of «con su propia página, su alcance y su precio»

#### Scenario: Store price never framed as closed

- **WHEN** the texts of the page that mention a closed price («precio cerrado») are read together with the store price
- **THEN** the store price is followed by `STORE_FINAL_PRICE_NOTE`, and no sentence that names the store or its price calls it «cerrado»

#### Scenario: Published prices unchanged

- **WHEN** site data is read after the change
- **THEN** the landing is `149 €`, the full website `399 €` and `STORE_FROM` `499 €`, as before the change

### Requirement: Both plans include one month of support

Both visible plans, the landing and the full website, SHALL list "Un mes de soporte tras el lanzamiento" from site data, and no copy on the page MUST say or imply that the support month belongs only to the full website.

#### Scenario: Support listed in both plans

- **WHEN** the plans section renders
- **THEN** the landing card and the full-website card each list "Un mes de soporte tras el lanzamiento"

#### Scenario: Support never framed as full-website only

- **WHEN** the process steps, bento tiles and FAQ answers are read
- **THEN** no sentence that mentions the support month restricts it to the full website

### Requirement: No editing panel is promised

The page and its site data SHALL NOT promise an editing panel (a content back office) or that the client edits texts, photos or prices on their own; where changes after delivery are discussed, the copy SHALL say that the first month of support covers questions and small adjustments made by Nuria and that an editing panel can be quoted separately on request, without a published price.

#### Scenario: No panel or self-editing promise

- **WHEN** the page copy and its site data are checked
- **THEN** every mention of a panel says it is not included or is quoted separately, and no text promises that the client edits the website themselves

#### Scenario: WordPress answer consistent with the plans

- **WHEN** the FAQ answer about WordPress or a custom website is read
- **THEN** it states that the plans on the page are custom websites without an editing panel and that a panel is quoted separately

### Requirement: Service offers equal the visible plans

The Service structured data SHALL list one Offer per visible plan with that plan's name and one-time price in EUR, without a monthly unit price, while the monthly offers of `/seo-local-sevilla/` stay unchanged.

#### Scenario: One-time offers

- **WHEN** the JSON-LD of the built page is read
- **THEN** the Service has two Offers named as the visible plans with prices 149 and 399 EUR and no `unitText` "MON"

#### Scenario: Reference page untouched

- **WHEN** the reference page check runs
- **THEN** the `/seo-local-sevilla/` Service still has its two monthly offers and equals the baseline

### Requirement: The FAQ uses only sourced questions and matches FAQPage

The FAQ SHALL contain only questions taken from the sourced list in NRD-165 (natural rewording allowed), each answer SHALL give the direct answer in its first two sentences, and the FAQPage SHALL list exactly the visible questions in the same order.

#### Scenario: FAQ equals FAQPage

- **WHEN** the template page check compares the visible FAQ with the FAQPage
- **THEN** both list the same questions in the same order

#### Scenario: Price questions answered with published prices

- **WHEN** an answer is about what a website costs or what budget is needed
- **THEN** it uses the published "desde 149 €" and "desde 399 €" and links to `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`

#### Scenario: Honest DIY objection

- **WHEN** the question about making the website yourself for free is included
- **THEN** the answer says when doing it yourself makes sense and when it does not, without targeting the DIY keyword in any heading

### Requirement: Proof and illustrations are honest

The page SHALL show only real, sourced figures and real client sites, omit a proof cell when its data is absent, caption hypothetical drawings "Ejemplo ilustrativo", and MUST NOT promise rankings, traffic or leads.

#### Scenario: Reviews unavailable at build time

- **WHEN** the Google reviews data is unavailable during the build
- **THEN** the rating cell and the review quote are omitted and the page still builds

### Requirement: Internal links stay coherent

The related links SHALL keep the reciprocal link with the price guide and the links to the software and portfolio pages recorded for this page, and every internal link SHALL end in `/`.

#### Scenario: Reciprocal pair intact

- **WHEN** the internal links of the built page are read
- **THEN** it links to `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/` and the guide still links back to `/diseno-web-sevilla/`

### Requirement: Domain and hosting ownership is developed once

The idea that the domain and the hosting stay in the client's name SHALL be developed only in the «La web es tuya» item of the programmer section. It MAY appear elsewhere only as a mention of 12 words or fewer in the bento tile title and in the advice to ask for the quote in writing, and in no other visible text or FAQ answer. The delivery time and that advice SHALL stay on the page.

#### Scenario: Ownership developed in one place

- **WHEN** the visible text of the built page and the FAQPage answers are split into sentences and every sentence that names the domain or the hosting together with «a tu nombre», «a nombre de», «tuya» or «te llevas» is listed
- **THEN** the list holds only the «La web es tuya» item, the tile title «Dominio y hosting a tu nombre» and the advice sentence «Elijas a quien elijas, pide por escrito qué incluye, cuánto cuesta y a nombre de quién quedan el dominio y el hosting.»

#### Scenario: Delivery time and written-quote advice kept

- **WHEN** the built page is read
- **THEN** it still states the 2 to 4 weeks delivery time and the advice to ask in writing what is included, what it costs and in whose name the domain and the hosting stay

### Requirement: The page has its own shorter zones list

The zones block SHALL list a subset of `SERVICE_ZONES` defined in `src/data/service-zones.ts`, shorter than the list `/seo-local-sevilla/` shows, and SHALL carry at least one sentence of its own about web design. `/seo-local-sevilla/` SHALL keep its zones and its visible word count.

#### Scenario: Shorter list of published zones

- **WHEN** the zones block of `/diseno-web-sevilla/` is compared with the one of `/seo-local-sevilla/`
- **THEN** it lists fewer zones, every one of them is in `SERVICE_ZONES`, none is in `ZONES_NOT_SERVED`, and its answer has a sentence about designing webs for businesses in the area

#### Scenario: Reference page unchanged

- **WHEN** `/seo-local-sevilla/` is built after the change
- **THEN** it lists every zone of `SERVICE_ZONES` in the same order and its visible word count equals the one before the change

### Requirement: The byline leads to the about page with its own sentence

The process byline SHALL link `/sobre-mi/` with a sentence other than «Puedes conocer mi trayectoria en sobre mí», with descriptive link text.

#### Scenario: Byline sentence

- **WHEN** the byline of the process section is read
- **THEN** it links `/sobre-mi/` from the words «mi trayectoria» inside a sentence that is not «Puedes conocer mi trayectoria en sobre mí»

### Requirement: The address section leads to the La Rinconada page

The address section of `/diseno-web-sevilla/` SHALL be headed "Dónde trabajo: dirección y teléfono" and SHALL hold a descriptive link to `/diseno-web-seo-la-rinconada/`. The page title and H1 SHALL keep targeting Seville.

#### Scenario: Approved heading and link

- **WHEN** the section labelled `nap-title` of the built page, its title and its H1 are read
- **THEN** the H2 is "Dónde trabajo: dirección y teléfono", the section links `/diseno-web-seo-la-rinconada/` with descriptive text, and the title and H1 still name Sevilla
