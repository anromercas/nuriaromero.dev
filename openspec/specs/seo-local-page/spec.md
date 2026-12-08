# seo-local-page Specification

## Purpose

Defines the FAQ of `/seo-local-sevilla/`: it answers what local SEO is, what it costs (prices read from the single pricing source in `seoLocal.pricing`) and how the Google Business Profile fits each plan, with direct answers and no promised result.

## Requirements

### Requirement: The local SEO FAQ defines local SEO first

`seoLocal.faqs` in `src/data/services.ts` SHALL open with the entry "¿Qué es el SEO local?", answered "Es el trabajo para que tu negocio aparezca en Google y en Google Maps cuando alguien cerca de ti busca lo que ofreces. Incluye tu ficha de Google, tus reseñas y, según el plan, tu web."

#### Scenario: New entries in place

- **WHEN** the questions of `seoLocal.faqs` are listed in order
- **THEN** there are 11, the first is "¿Qué es el SEO local?" and "¿Cuánto cuesta el SEO local?" comes immediately after "¿Qué diferencia hay entre Local y Local Pro?", with the other 9 existing questions unchanged and in their current relative order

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
- **THEN** the FAQPage JSON-LD of `/seo-local-sevilla/` and its page in `/ai/faq.json` list the same 11 questions and answers as the visible FAQ, and `check-seo-16` matches the regenerated baseline fixture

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
