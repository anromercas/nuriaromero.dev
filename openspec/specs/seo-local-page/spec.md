# seo-local-page Specification

## Purpose

Defines the FAQ of `/seo-local-sevilla/`: it answers what local SEO is, what it costs (prices read from the single pricing source in `seoLocal.pricing`) and how the Google Business Profile fits each plan, with direct answers and no promised result.

## Requirements

### Requirement: The local SEO FAQ defines local SEO first

`seoLocal.faqs` in `src/data/services.ts` SHALL open with the entry "¿Qué es el SEO local?", answered "Es el trabajo para que tu negocio aparezca en Google y en Google Maps cuando alguien cerca de ti busca lo que ofreces. Incluye tu ficha de Google, tus reseñas y, según el plan, tu web."

#### Scenario: New entries in place

- **WHEN** the questions of `seoLocal.faqs` are listed in order
- **THEN** there are 12, the first is "¿Qué es el SEO local?", "¿Cuánto cuesta el SEO local?" comes immediately after "¿Qué diferencia hay entre Local y Local Pro?", the last is the question that contains "experto SEO en Sevilla", and the other 9 existing questions are unchanged and in their current relative order

### Requirement: The local SEO FAQ states the price from the pricing source

`seoLocal.faqs` SHALL contain "¿Cuánto cuesta el SEO local?" right after "¿Qué diferencia hay entre Local y Local Pro?", answered `El plan Local cuesta ${tierFrom(seoLocal, "Local")} y el Local Pro, ${tierFrom(seoLocal, "Local Pro")}. Se facturan mes a mes y no hay cuota de puesta en marcha aparte.` Both prices SHALL be read from `seoLocal.pricing.tiers` when the answer is read, never written as literals.

#### Scenario: Price answer renders the plan prices

- **WHEN** the answer of "¿Cuánto cuesta el SEO local?" is read
- **THEN** it equals "El plan Local cuesta 300 €/mes + IVA y el Local Pro, 500 €/mes + IVA. Se facturan mes a mes y no hay cuota de puesta en marcha aparte."

#### Scenario: Price answer stops reading the pricing source

- **WHEN** the `from` of the "Local" tier of `seoLocal.pricing` is changed in a test and the answer of "¿Cuánto cuesta el SEO local?" is read again
- **THEN** the answer contains the changed value; and if the answer is rewritten with a typed price instead of `tierFrom(seoLocal, ...)`, `tests/seo-local-faq.test.js` fails

#### Scenario: Structured data and AI files stay equal to the visible FAQ

- **WHEN** the site is built and `pnpm check:seo:dist` and `node --test tests/*.test.js` run
- **THEN** the FAQPage JSON-LD of `/seo-local-sevilla/` and its page in `/ai/faq.json` list the same 12 questions and answers as the visible FAQ, and `check-seo-16` matches the regenerated baseline fixture

### Requirement: The Google Maps entry explains the Google Business Profile and the plans

The answer of "¿Cómo puede aparecer mi negocio en Google Maps?" SHALL keep its first sentence, SHALL add, as its second sentence, "Esa ficha es la base del SEO local: el plan Local la mantiene al día y Local Pro suma el trabajo en la web.", and SHALL keep its closing sentence on distance and the first position. It SHALL contain no digit.

#### Scenario: Merged L8 sentence

- **WHEN** the answer of "¿Cómo puede aparecer mi negocio en Google Maps?" is read
- **THEN** it starts with "Con una ficha de Google Business Profile completa y coherente", contains "Esa ficha es la base del SEO local: el plan Local la mantiene al día y Local Pro suma el trabajo en la web." and contains no digit

### Requirement: Local SEO FAQ answers lead with the answer and promise nothing

Every answer of `seoLocal.faqs` added or changed by this requirement set SHALL open with a sentence that directly answers its question and SHALL NOT promise a position, a result, a timeline or a citation by an AI assistant.

#### Scenario: No promises in the new answers

- **WHEN** the answers of "¿Qué es el SEO local?", "¿Cuánto cuesta el SEO local?" and "¿Cómo puede aparecer mi negocio en Google Maps?" are scanned
- **THEN** none matches a promise of a guaranteed result, a first or top position, a timeline in days, weeks or months, or a recommendation or citation by ChatGPT or an AI assistant

### Requirement: The local SEO page names the zones where I work

`/seo-local-sevilla/` SHALL show a section with a Spanish heading about the zones of Seville where I work that lists, each as its own list item and spelled exactly as in the site's single zones data list, the 17 municipalities and 9 neighbourhoods of Sevilla capital confirmed by the owner, and SHALL NOT list any zone of the owner's excluded list.

#### Scenario: Confirmed zones listed exactly

- **WHEN** the built page is read
- **THEN** a section whose h2 contains "Zonas" holds list items whose texts equal, in order, the 17 municipalities (La Rinconada, Mairena del Alcor, Alcalá de Guadaíra, El Viso del Alcor, San José de la Rinconada, Brenes, Sevilla capital, La Algaba, Alcalá del Río, Carmona, Dos Hermanas, Camas, Santiponce, Villaverde del Río, San Juan de Aznalfarache, Gelves, Tomares) and then the 9 neighbourhoods (Sevilla Este, Alcosa, Torreblanca, Pino Montano, Nervión, Macarena, Casco Antiguo, Triana, Los Remedios)
- **AND** the comparison is item by item on the exact label, never by substring, and the check fails on the page built before this change

#### Scenario: Excluded zones absent

- **WHEN** the list items of the zones section are compared with the excluded list (Burguillos, Cantillana, Guillena, Tocina, Utrera, Castilleja de la Cuesta, Castilleja de Guzmán, Mairena del Aljarafe, Salteras, Valencina de la Concepción, Villanueva del Río y Minas)
- **THEN** no list item equals an excluded zone

#### Scenario: List read from the data source

- **WHEN** a zone is added to or removed from the zones data list and the page is built
- **THEN** the section shows the new list without any edit to the page or component text

### Requirement: The zones section is short, answers first and sits near the top

The zones section SHALL have at most 120 visible words including the zone names, SHALL open, before the lists, with a direct answer of 15 to 45 words in one or two sentences saying what changes for a business in those zones, SHALL contain "SEO local Sevilla" at most once, SHALL promise no Google position and no appearance in AI answers, and SHALL start in the first half of the page content.

#### Scenario: Word limit and lead

- **WHEN** the template page check and the zones check read the built section
- **THEN** it has at most 120 words, its direct answer has 15 to 45 words and comes before the first list, and "SEO local Sevilla" occurs at most once

#### Scenario: In the first half of the page

- **WHEN** the built `<main>` is read from the top
- **THEN** the zones section starts before the middle of the visible text, right after the review section

#### Scenario: No promises

- **WHEN** the section text is scanned
- **THEN** it matches no promise of a position, first place, guaranteed result or recommendation or citation by Google, ChatGPT or an AI assistant

### Requirement: Adding the zones section keeps the page contract

After the zones section is added, `/seo-local-sevilla/` SHALL keep one H1, its current FAQ, the address block showing La Rinconada and the same `areaServed` in its structured data; the reference baseline SHALL be regenerated only for the new headings.

#### Scenario: Rest of the page unchanged

- **WHEN** the page is built and the reference and local SEO checks run
- **THEN** there is one H1, the FAQ questions and answers are unchanged, the address block shows "La Rinconada" and the JSON-LD (including `areaServed`) equals the previous baseline, which differs only in the h2-h3 outline lines of the new section

#### Scenario: All checks pass

- **WHEN** `node --test tests/*.test.js`, `pnpm build` and `pnpm check:seo:dist` run
- **THEN** all pass, including the zones test that failed before the change

### Requirement: The permanence answer is shared with the home

`seoLocal.faqs` SHALL contain "¿Hay una puesta en marcha separada o una permanencia?" answered "No se cobra una puesta en marcha independiente. Los planes se facturan mes a mes y las condiciones publicadas no establecen una permanencia contractual.", defined once in the site data and reused by the home FAQ, and the answer SHALL NOT refer to "esta página".

#### Scenario: Reworded permanence answer

- **WHEN** the answer of "¿Hay una puesta en marcha separada o una permanencia?" in `seoLocal.faqs` is read
- **THEN** it equals the text above, does not contain "esta página", and the question keeps its position among the 11 questions

#### Scenario: One source for both pages

- **WHEN** the permanence entries of `seoLocal.faqs` and of the home FAQ are compared
- **THEN** they are the same object read from one exported constant, and the FAQPage JSON-LD and `/ai/faq.json` of both pages carry the reworded answer

### Requirement: The pricing section heading names a plan SEO and keeps the plans

The keyword H2 of the pricing section of `/seo-local-sevilla/` (the heading labelled `planes-title`, not its display line) SHALL contain "plan SEO" (case-insensitive). The plans, their names, prices, included items and notes SHALL stay identical, character for character, to the ones published before the change, and SHALL keep being read from `seoLocal.pricing.tiers`.

#### Scenario: Pricing H2 names a plan SEO

- **WHEN** the built `/seo-local-sevilla/` is read
- **THEN** the visible text of `h2#planes-title` contains "plan SEO" (case-insensitive) and the display line after it is still "Dos planes, con un alcance claro"

#### Scenario: Plans and prices unchanged

- **WHEN** the pricing section of the built page is compared with `seoLocal.pricing.tiers` and with the page published before the change
- **THEN** every tier name, `from` price, included item and note appears in the section exactly as in the data, the data is unchanged by this story ("Local" at "300 €/mes + IVA", "Local Pro" at "500 €/mes + IVA"), and the JSON-LD offers in the check-seo-16 baseline are unchanged

### Requirement: Title, H1 and the assigned terms stay where they are

The change SHALL NOT alter the `<title>` or the H1 of `/seo-local-sevilla/`. "agencia SEO en Sevilla" SHALL stay in the comparison H2, and "posicionamiento web en Sevilla" SHALL stay in the review H2 and in the hero subtitle.

#### Scenario: Title, H1 and terms kept

- **WHEN** the built page is read after the change
- **THEN** the title is "SEO local Sevilla y posicionamiento web | Desde 300 €/mes + IVA", the H1 is "SEO local Sevilla y posicionamiento web", `h2#agencia-title` contains "Agencia SEO en Sevilla", `h2#revision-title` contains "Posicionamiento web en Sevilla" and the hero subtitle contains "posicionamiento web en Sevilla"

#### Scenario: Build checks pass

- **WHEN** `pnpm build` and `pnpm check:seo:dist` run on the branch
- **THEN** every check passes, including check-seo-07 with the page's content signals and check-seo-16 against the regenerated baseline

### Requirement: The La Rinconada NAP section opens with a direct answer

The NAP section "Consultora SEO en La Rinconada: dirección y teléfono" of `/seo-local-sevilla/` SHALL contain, right after its H2, one direct-answer sentence that contains "consultora SEO en La Rinconada" (or "consultor SEO en La Rinconada"). The municipality and the name in that sentence SHALL be read from the site data source, and the name, address and phone of the block SHALL keep coming from that source. The section SHALL hold a descriptive link to `/diseno-web-seo-la-rinconada/`, and the page title and H1 SHALL keep targeting Seville. Every other page that renders the NAP block, without an answer, SHALL hold no direct-answer paragraph.

#### Scenario: Direct answer names the consultora SEO en La Rinconada

- **WHEN** the section labelled `nap-title` of the built page is read
- **THEN** it holds one paragraph marked as a direct answer, placed before the address, whose text contains "consultora SEO en La Rinconada" or "consultor SEO en La Rinconada" and promises no position or result

#### Scenario: NAP comes from the site data source

- **WHEN** the address block of the section is read
- **THEN** it shows `SITE.name`, `SITE.address.full` and `SITE.phone` with the `tel:+${SITE.whatsapp}` link, and neither the page nor the component types the address, the phone or "La Rinconada" as a literal for the answer

#### Scenario: Other NAP blocks unchanged

- **WHEN** every page other than `/seo-local-sevilla/` that renders the NAP block is built (today `/`, `/contacto/`, `/automatizaciones/`, `/inteligencia-artificial/`, `/desarrollo-software-medida/`, `/diseno-web-sevilla/`, `/seo-para-ia/` and `/tienda-online-sevilla/`)
- **THEN** their NAP sections hold no direct-answer paragraph, and only `/diseno-web-sevilla/` differs from before, by its heading and link

#### Scenario: Approved heading and link to La Rinconada

- **WHEN** the section labelled `nap-title` of the built page, its title and its H1 are read
- **THEN** the H2 is "Consultora SEO en La Rinconada: dirección y teléfono", the section links `/diseno-web-seo-la-rinconada/` with descriptive text, and the title and H1 still name Sevilla

### Requirement: The FAQ answers what an experto SEO en Sevilla does

`seoLocal.faqs` SHALL contain exactly one question that contains "experto SEO en Sevilla" (case-insensitive), added as the last entry. Its answer SHALL open with a sentence that answers the question directly, SHALL have at most 60 words, SHALL NOT contain "consultor SEO en Sevilla" nor "agencia", and SHALL NOT promise a position, a result, a timeline or a citation by an AI assistant. The question and answer SHALL appear in the FAQPage JSON-LD of the page.

#### Scenario: One question, short answer, no home term

- **WHEN** the visible FAQ of the built page is read
- **THEN** exactly one question contains "experto SEO en Sevilla", it is the last one, and its answer has at most 60 words and contains neither "consultor SEO en Sevilla" nor "agencia"

#### Scenario: The question is in the FAQPage structured data

- **WHEN** the FAQPage JSON-LD of the built page is read
- **THEN** it holds the same question with the same answer text as the visible FAQ

### Requirement: The change adds between 0 and 180 words

Measured with `mainWordCount` (`scripts/lib/page-contract.mjs`, the counter of check-seo-17) on a build without the Google reviews key, the visible `<main>` text of `/seo-local-sevilla/` after the change SHALL be between the count of the build before the change (B) and B + 180 words.

#### Scenario: Word delta against the base build

- **WHEN** `mainWordCount` is run on `dist/seo-local-sevilla/index.html` built from the branch point and from the branch, both without a Google reviews key
- **THEN** the branch count minus the base count is between 0 and 180

#### Scenario: Word range enforced by the build check

- **WHEN** check-seo-17 runs on the built site
- **THEN** it enforces the `/seo-local-sevilla/` word range `[B, B + 180]` registered in `scripts/lib/template-pages.mjs`, and fails outside it

### Requirement: A build check guards the three answers

A check on the built site, part of `pnpm check:seo:dist`, SHALL fail with a message naming the missing item when `/seo-local-sevilla/` loses the "plan SEO" pricing H2, the La Rinconada direct answer with the site NAP, or the single "experto SEO en Sevilla" FAQ entry with its at-most-60-word answer in the visible FAQ and the FAQPage JSON-LD. It SHALL also fail, showing the phrase found, when that answer contains the home term, in any of the forms the last scenario of this requirement lists.

#### Scenario: Missing plan SEO heading fails

- **WHEN** the check runs on a page whose `h2#planes-title` does not contain "plan SEO", or whose pricing section misses a tier name, price or included item from `seoLocal.pricing.tiers`
- **THEN** it exits non-zero naming the pricing heading or the missing tier text

#### Scenario: Missing La Rinconada answer fails

- **WHEN** the check runs on a page whose NAP section has no direct answer with "consultora SEO en La Rinconada" or "consultor SEO en La Rinconada", or whose address block differs from `SITE`
- **THEN** it exits non-zero naming the NAP section

#### Scenario: Missing or invalid experto question fails

- **WHEN** the check runs on a page with zero or two visible questions containing "experto SEO en Sevilla", or whose answer has more than 60 words or contains a form of the home term, or whose question is absent from the FAQPage JSON-LD
- **THEN** it exits non-zero naming the FAQ rule that failed

#### Scenario: Every form of the home term in the experto answer fails

- **WHEN** the answer to the "experto SEO en Sevilla" question contains "consultora SEO en Sevilla", "consultores SEO en Sevilla", "consultoras SEO en Sevilla" or "Consultor de SEO en Sevilla"
- **THEN** the check exits non-zero with a message that shows the phrase as it is written in the answer; the home term is "consultor", "consultora", "consultores" or "consultoras", then "SEO en Sevilla" or "de SEO en Sevilla", case-insensitive

### Requirement: The page term ledger is versioned with the change

The term ledger `seo/pages/seo-local-sevilla.json` SHALL be committed with the change and SHALL hold the long-tail assignments of 2026-12-13 (`consultor seo en la rinconada`, `plan seo sevilla`, `experto seo sevilla`) as `assign` history entries dated 2026-12-13, the `cycle-open` entry of task NRD-520 dated 2026-12-13, and a `lastChange` with ref NRD-520 whose date is the change date and whose `nextMeasure` is that date plus `seo.pages.remeasureDays` (31).

#### Scenario: Ledger holds assignments, change date and next measure

- **WHEN** the owner reads `seo/pages/seo-local-sevilla.json` on the merged branch
- **THEN** its `longTail` contains the three 2026-12-13 terms after the existing two, its history keeps the 2026-12-11 entries first and then holds the three `assign` entries and the `cycle-open` of NRD-520 dated 2026-12-13 and a `change` entry with ref NRD-520, `lastChange.date` is the change date, `nextMeasure` is that date plus 31 days, and `seo-ledger.mjs check` passes

### Requirement: check-seo-28 reads the pricing section and the NAP block whole

check-seo-28 SHALL read the pricing section (`#precios`) and the NAP section (labelled `nap-title`) of `/seo-local-sevilla/` from their opening tag to their matching `</section>`, counting nested sections. It SHALL fail, naming the section, when that matching close is missing.

#### Scenario: Nested section is read whole

- **WHEN** the check runs on a page whose pricing section or NAP section holds a nested `<section>` before the tier texts or the address block
- **THEN** it reads the whole outer section and reports no pricing or NAP failure for a page that is otherwise valid

#### Scenario: Unclosed section fails

- **WHEN** the check runs on a page whose pricing section or NAP section has no matching `</section>` inside `<main>`
- **THEN** it exits non-zero with a message that names that section and its missing close, instead of reading the text that follows it

#### Scenario: Enclosing container is not read

- **WHEN** the pricing section or the NAP section sits inside a container that is also a `<section>`, and a tier text or the address block appears only in the container after the inner section closes
- **THEN** the check reads only the inner section and reports the missing tier text or address block

#### Scenario: Published page passes unchanged

- **WHEN** the unit tests, `pnpm build` and `pnpm check:seo:dist` run on the branch, whose diff touches only `scripts/`, `tests/` and `openspec/`
- **THEN** every test and check passes and the built `/seo-local-sevilla/` is identical to the build of the branch point

### Requirement: The /seo-local-sevilla/ guards read each rule from one source

The word range of `/seo-local-sevilla/` SHALL exist only in `scripts/lib/template-pages.mjs`, and the "no promises" pattern only as `PROMISE` in `scripts/lib/seo-local-queries-contract.mjs`; tests SHALL read both from there.

#### Scenario: Word range read from the template contract

- **WHEN** the `/seo-local-sevilla/` range in `scripts/lib/template-pages.mjs` is changed to another `[B, B + 180]` and the tests run
- **THEN** the range test and check-seo-17 use the new value, no other file needs an edit, and a structural test fails if any test file types the range numbers

#### Scenario: Promise pattern shared by the FAQ test and the build check

- **WHEN** an expression is added to `PROMISE` and an answer containing it is checked
- **THEN** both the FAQ test of `tests/seo-local-faq.test.js` and the NAP rule of check-seo-28 reject it, and a structural test fails if the FAQ test re-types the pattern instead of importing it

### Requirement: check-seo-28 fails when the sections of `<main>` do not balance

When the `<section>` opening tags and `</section>` closes inside `<main>` of `/seo-local-sevilla/` do not balance, check-seo-28 SHALL report both the pricing section and the NAP section as unclosed, because an unbalanced `<main>` cannot tell which section lost its close.

#### Scenario: Missing close inside a container fails both sections

- **WHEN** the check runs on a page whose `<main>` has more `<section>` opening tags than `</section>` closes, for example a pricing or NAP section inside a container `<section>` with only one close left for both
- **THEN** it exits non-zero with an `AC1` message that `#precios` has no closing `</section>` and an `AC2` message that the NAP section (`nap-title`) has no closing `</section>`

#### Scenario: Surplus close fails both sections

- **WHEN** the check runs on a page whose `<main>` has more `</section>` closes than `<section>` opening tags
- **THEN** it exits non-zero with the same `AC1` and `AC2` unclosed-section messages

### Requirement: The NAP block leaves consultor SEO en Sevilla to the home

check-seo-28 SHALL fail, naming the NAP section (`nap-title`) and the phrase found, when the visible text of the NAP section of `/seo-local-sevilla/` contains a form of the home term: "consultor", "consultora", "consultores" or "consultoras", then "SEO en Sevilla" or "de SEO en Sevilla", case-insensitive. The rule SHALL read the whole section, not only its direct answer. It SHALL read visible text only: attributes such as `aria-label` are not read.

#### Scenario: Masculine home term in the NAP answer fails

- **WHEN** the check runs on a page whose NAP direct answer contains "consultor SEO en Sevilla"
- **THEN** it exits non-zero with a message that names the NAP section (`nap-title`) and the home term

#### Scenario: Feminine home term in the NAP answer fails

- **WHEN** the check runs on a page whose NAP direct answer contains "consultora SEO en Sevilla"
- **THEN** it exits non-zero with a message that names the NAP section (`nap-title`) and the home term

#### Scenario: Published page passes unchanged

- **WHEN** the unit tests, `pnpm build` and `pnpm check:seo:dist` run on the branch, whose diff touches only `scripts/`, `tests/` and `openspec/`
- **THEN** every test and check passes, including a new test that failed before the change, and the built `/seo-local-sevilla/` is identical to the build of the branch point

#### Scenario: Home term outside the NAP block does not fail

- **WHEN** the check runs on a page that links to the home with the text "consultor SEO en Sevilla" outside the NAP section and outside the answer to the "experto" question, and neither of them contains a form of the term
- **THEN** the check reports no failure for that link

#### Scenario: Home term anywhere else in the NAP block fails

- **WHEN** the heading, the address, the Maps link or a paragraph added after them in the NAP section contains "consultor SEO en Sevilla", "consultora SEO en Sevilla", a plural or a form with "de", and the direct answer does not
- **THEN** the check exits non-zero with a message that names the NAP section (`nap-title`) and shows the phrase found

#### Scenario: Home term in an attribute is not read

- **WHEN** the NAP section holds the term only in an `aria-label`
- **THEN** the NAP rule reports no failure
