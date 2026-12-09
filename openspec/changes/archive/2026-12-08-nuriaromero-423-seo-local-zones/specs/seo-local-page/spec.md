## ADDED Requirements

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
