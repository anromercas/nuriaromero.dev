# NRD-746 - Copy and local facts of the La Rinconada page

Path: light. A Spanish copy document for the owner plus one test, in one layer, touching no living spec and nothing the site publishes. There is no OpenSpec change; this file is the design and Jira holds the status (same shape as NRD-740).

## Why

[NRD-746](https://nuriaromerodev.atlassian.net/browse/NRD-746), epic NRD-2 (M1). First part of [NRD-329](https://nuriaromerodev.atlassian.net/browse/NRD-329), which it blocks. On 2026-12-25 the owner chose to try one municipality page and asked to validate its local facts and text before anything is built. Her decision stands above the study of the same day, which recommended no municipality page.

## What changes

- `docs/page-copy/la-rinconada.md`: the full page copy in Spanish, its facts with sources, the search split and the owner's questions, marked as pending her approval.
- `tests/la-rinconada-copy.test.js`: checks the parts that follow fixed rules.

## Out of scope

- Building or publishing the page, and any change under `src/` or `public/` (NRD-329).
- Changing `/seo-local-sevilla/`, `/diseno-web-sevilla/`, prices, offers, `keywordOwners` or rank tracking.
- Other municipalities and new paid queries.

## Acceptance criteria

- AC1: Dado que la dueña abre el documento del repositorio, cuando lo lee, entonces encuentra el texto completo en español de una página para negocios de La Rinconada y San José de la Rinconada: título, descripción, encabezado principal, secciones, preguntas frecuentes, llamada a reservar y la dirección propuesta de la página.
- AC2: Dado que el texto contiene un dato del municipio, del negocio o de la zona, cuando la dueña lo revisa, entonces ve su fuente y la fecha de consulta, y los datos que solo ella puede confirmar aparecen en una lista aparte.
- AC3: Dado que el texto presenta los servicios, cuando se lee entero, entonces cubre diseño web, SEO local y ficha de Google, y usa solo ofertas y precios que la web ya publica.
- AC4: Dado que el texto habla de clientes, trabajos o resultados, cuando se revisa, entonces no hay ningún caso, cliente, cifra ni escenario inventado, ni se promete una posición o un número de contactos.
- AC5: Dado que /seo-local-sevilla/ y /diseno-web-sevilla/ ya apuntan a Sevilla, cuando se comparan sus títulos y encabezados con los de la página nueva, entonces la nueva apunta solo a La Rinconada y el documento dice qué búsquedas le corresponden a cada una.
- AC6: Dado que la página no puede ser una copia con el nombre del pueblo cambiado, cuando se compara su texto con el de esas dos páginas, entonces el documento señala qué secciones son propias de La Rinconada y ninguna repite párrafos enteros de ellas.
- AC7: Dado que el documento está terminado, cuando se integra en el repositorio, entonces la web publicada no cambia y el texto queda marcado como pendiente de la aprobación de la dueña.
- AC8: Dado que /seo-local-sevilla/ y /diseno-web-sevilla/ ya nombran La Rinconada en un encabezado de sección («SEO local desde La Rinconada, Sevilla» y «Diseño web desde La Rinconada, Sevilla»), cuando la dueña lee el reparto de búsquedas, entonces ve esos dos choques con el cambio propuesto para cada uno, anotados para NRD-329, y las dos páginas siguen como están.
- AC9: Dado que cada búsqueda debe tener una sola página, cuando se lee el reparto, entonces «diseño web la rinconada», «seo la rinconada» y «consultor seo en la rinconada» tienen cada una una única página asignada, y la última sigue en /seo-local-sevilla/.
- AC10: Dado que la dueña aún no ha dicho con qué tipos de negocio ha trabajado en La Rinconada, si hay un cliente o trabajo que pueda nombrar, si se reúne allí en persona y cuánto tarda en llegar, y qué lugares merece la pena nombrar, cuando se lee el texto sin esas respuestas, entonces está completo, las frases que dependen de ellas aparecen marcadas como opcionales, las cuatro preguntas figuran en la lista de datos que solo ella puede confirmar y no se afirma que haya reuniones presenciales.
- AC11: Dado que el texto muestra precios, cuando la dueña los revisa, entonces cada uno aparece tal como está publicado, con el nombre del plan, si es pago único o mensual y el dato del sitio del que sale, y la duda de si los precios de diseño web llevan IVA incluido figura en la lista de datos que solo ella puede confirmar, sin resolverla en el texto.
- AC12: Dado que el texto aprobado debe pasar a la página sin reescribirse, cuando se revisa el documento, entonces indica el total de palabras y el rango propuesto para la página, y las secciones de servicios, precio, forma de trabajar y preguntas frecuentes empiezan con una respuesta directa de 15 a 45 palabras.

## Decisions

### D1 One document, with the copy fenced off from the notes

The document lives in `docs/page-copy/`, which the site never reads. The copy sits between `<!-- copy:start -->` and `<!-- copy:end -->` as plain Markdown (`#` for the H1, `##` for sections, `###` for each question), so NRD-329 can move it across unchanged and the test can read it. Everything outside is notes for the owner.

### D2 Approval is one line only the owner changes

The second block of the document reads `Estado: pendiente de la aprobación de la dueña`. The test accepts that line or `Estado: aprobado por la dueña el YYYY-MM-DD`, so her approval does not break CI. No agent writes the approved form. NRD-329 reads this line before building.

### D3 Proposed address, title and H1

- Address: `/diseno-web-seo-la-rinconada/`. It names both services, and the page owns one search for each.
- Title: `Diseño web en La Rinconada y SEO local | Web desde 149 €`, at most 65 characters. The site adds the brand (ADR 0016), so the document says so and does not write it.
- Description: `Diseño web, SEO local y ficha de Google para negocios de La Rinconada y San José de la Rinconada. Web desde 149 € y SEO desde 300 €/mes + IVA.`, at most 160 characters.
- H1: `Diseño web y SEO en La Rinconada`.

The word "Sevilla" does not appear in the title, H1 or any section heading. It may appear in the body, for example in the postal address.

### D4 Search split

| Search                                                                                  | Only page                                                           |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| diseño web la rinconada; diseño web san josé de la rinconada                            | `/diseno-web-seo-la-rinconada/`                                     |
| seo la rinconada; seo san josé de la rinconada                                          | `/diseno-web-seo-la-rinconada/`                                     |
| consultor seo en la rinconada, with or without "en", and "consultora"                   | `/seo-local-sevilla/` (PO decision, 2026-12-26)                     |
| seo local sevilla, agencia seo sevilla, posicionamiento web sevilla; diseño web sevilla | their current owners in `keywordOwners` (`src/data/seo-intents.ts`) |

The new page has neither "consultor SEO" nor "consultora SEO" in its title or headings. The registry is not edited here: the document notes that NRD-329 adds the new rows.

### D5 The two heading clashes and the change proposed for NRD-329

| Page                   | Heading today                            | Proposed heading                                       |
| ---------------------- | ---------------------------------------- | ------------------------------------------------------ |
| `/seo-local-sevilla/`  | «SEO local desde La Rinconada, Sevilla»  | «Consultora SEO en La Rinconada: dirección y teléfono» |
| `/diseno-web-sevilla/` | «Diseño web desde La Rinconada, Sevilla» | «Dónde trabajo: dirección y teléfono»                  |

The first keeps the search that page owns; the second leaves "diseño web la rinconada" to the new page. For NRD-329: the first heading is pinned in `openspec/specs/seo-local-page/spec.md` (requirement on the NAP section), `tests/template-components.test.js`, `tests/seo-local-ficha-redesign.test.js`, `tests/check-seo-28.test.js` and `tests/fixtures/seo-local-sevilla.baseline.json`, so that story needs a MODIFIED requirement. The document also mentions a weaker overlap outside AC8: `/seo-para-ia/` has the heading «SEO para IA desde La Rinconada, Sevilla».

### D6 Sections, and which are the page's own

In this order. "Key" sections open with the direct answer of AC12 in one or two sentences.

| #   | Section heading                                      | Own | Content                                                                                                       |
| --- | ---------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------- |
| 1   | Qué puedo hacer por tu negocio en La Rinconada       | no  | Key (services): web design, local SEO, Google listing                                                         |
| 2   | La Rinconada y San José: un municipio, dos núcleos   | yes | Facts F1 to F3 and what they mean for how a business states where it is                                       |
| 3   | Tu ficha de Google, con la dirección bien puesta     | yes | Same real address, written the same way in listing, web and directories; which of the two place names to show |
| 4   | Trabajo desde La Rinconada                           | yes | Who she is, published address and phone, direct contact                                                       |
| 5   | Cuánto cuesta una web o el SEO en La Rinconada       | no  | Key (price): the four plans of D7                                                                             |
| 6   | Cómo trabajo con tu negocio                          | no  | Key (way of working): from the call to the web or the monthly work                                            |
| 7   | Preguntas frecuentes sobre web y SEO en La Rinconada | yes | Key (FAQ): 5 questions                                                                                        |
| 8   | Reserva una llamada sobre tu negocio en La Rinconada | no  | Closing text and the button "Reservar una llamada" (`bookingUrl` in `src/data/site.ts`)                       |

FAQ questions: whether she works with businesses in San José de la Rinconada; which place name goes in the Google listing; whether one can start with only the web or only the listing; which option suits a small shop; whether she can promise the first position (no, and why). None repeats a question of the service pages (`check-seo-07` measures this once the page exists).

The document has a table with these headings, the "propia" mark and one line of reason each. Common sections are written anew, not pasted.

### D7 Prices are copied from the published data and traced to it

| Plan                           | Published price | Billing    | Source in `src/data/services.ts`  |
| ------------------------------ | --------------- | ---------- | --------------------------------- |
| Landing de una página          | 149 €           | pago único | `disenoWeb.pricing.tiers[0].from` |
| Web completa (hasta 5 páginas) | 399 €           | pago único | `disenoWeb.pricing.tiers[1].from` |
| Local                          | 300 €/mes + IVA | mensual    | `seoLocal.pricing.tiers[0].from`  |
| Local Pro                      | 500 €/mes + IVA | mensual    | `seoLocal.pricing.tiers[1].from`  |

"Pago único" comes from `disenoWeb.tierBilling` (`one-time`). The copy always says "desde", as the site does, and describes each plan in one own sentence that stays inside its published `includes`; it does not paste those lists. For example, registering the Google listing belongs to the complete web, not to the landing. It says nothing about VAT on the web prices. No other amount in euros appears.

### D8 Local facts already checked for this design

Checked on 2026-12-26 on free public pages. The document cites them with that date, or a later one if the developer opens the source again.

| Id  | Fact                                                                               | Source                                                                    |
| --- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| F1  | 41.103 inhabitants on 1 January 2026                                               | INE, table 2895, `https://www.ine.es/jaxiT3/Tabla.htm?t=2895`             |
| F2  | 2.239 companies on 1 January 2025; 909 of them in trade, transport and hospitality | INE, table 4721, `https://www.ine.es/jaxiT3/Tabla.htm?t=4721`             |
| F3  | The main nuclei are La Rinconada (the town) and San José de la Rinconada           | Town council, `https://www.larinconada.es/es/ciudad/situacion-geografica` |
| F4  | Published address and phone, in La Rinconada                                       | `SITE.address.full` and `SITE.phone` in `src/data/site.ts`                |
| F5  | More than 12 years making software                                                 | `SITE_PROOF` in `src/data/site.ts`                                        |
| F6  | Both places are in the published service zone                                      | `SERVICE_ZONES` in `src/data/service-zones.ts`                            |

The distance to Seville is left out: the council's own page says 9 km and other sources say 12. No other place in the town is named, because that is question P4. Search volumes and positions belong in the notes, never in the copy.

### D9 What only the owner can confirm

- P1: which types of business she has worked with in La Rinconada.
- P2: whether there is a client or job there she may name.
- P3: whether she meets clients there in person, and how long she takes to arrive.
- P4: which places are worth naming.
- P5: whether the web design prices include VAT.

Sentences that depend on P1 to P4 are quoted lines inside the copy, `> Opcional (P1): …`, with a gap in square brackets where her answer goes. They are not counted as words and the text reads complete without them. Outside those lines the copy does not say or imply that she has had clients there or meets anyone in person. P5 has no optional sentence.

### D10 Length

The copy has 700 to 850 words, measured with `countWords` (`scripts/lib/word-count.mjs`) without the optional lines. The document states the exact total and proposes 750 to 1000 for the page, because the built page adds buttons, links and the address block. For comparison, the other service pages range from 750-850 to 1850-2150 (`scripts/lib/template-pages.mjs`).

## Requirements and scenarios

### Requirement: Complete copy, pending approval

The document SHALL hold the address, title, description, H1, sections, questions and booking call of the page, and MUST be marked as pending the owner's approval.

#### Scenario: SC1 The document is complete (AC1, AC7)

- WHEN the document is read
- THEN it has the state line of D2, the address, title and description of D3, one H1, the eight sections of D6 in order, five questions and the button text "Reservar una llamada"

#### Scenario: SC2 The site does not change (AC7)

- WHEN the branch is compared with `develop`
- THEN no file under `src/` or `public/` differs

### Requirement: Published offers only

The copy MUST cover web design, local SEO and the Google listing, and MUST show only prices found in the site data.

#### Scenario: SC3 Prices match the site (AC3, AC11)

- WHEN the amounts in euros of the copy, title and description are compared with `disenoWeb` and `seoLocal`
- THEN each one equals a published `from`, and the price table gives plan, billing and source for the four plans

#### Scenario: SC4 VAT stays an open question (AC11)

- WHEN the copy and the owner's list are read
- THEN the web prices carry no mention of VAT and P5 is in the list

### Requirement: Honest and sourced

Every fact about the town, the business or the zone SHALL have a source and a date, and the copy MUST NOT invent proof or promise results.

#### Scenario: SC5 Facts table (AC2)

- WHEN the facts table is read
- THEN every row has the sentence as it appears in the copy, a source and a date `YYYY-MM-DD`

#### Scenario: SC6 No invented proof and no promises (AC4)

- WHEN the copy is reviewed
- THEN it names no client, case, result or scenario that the site does not publish, and promises no position or number of contacts

#### Scenario: SC7 Complete without her answers (AC10)

- WHEN the optional lines are removed
- THEN every section still has text, nothing says there are meetings in person, no square brackets remain, and P1 to P4 are in the owner's list

### Requirement: One page per search

The document SHALL assign each search to one page, and the new page's title and headings MUST target only La Rinconada.

#### Scenario: SC8 Title and headings (AC5, AC9)

- WHEN the title, H1 and section headings are normalised
- THEN none contains "sevilla", "consultor seo", "consultora seo" or a `keywordOwners` search, and the title and H1 contain "la rinconada"

#### Scenario: SC9 Search split (AC5, AC9)

- WHEN the split table is read
- THEN each search appears once with one page, and "consultor seo en la rinconada" is on `/seo-local-sevilla/`

#### Scenario: SC10 Heading clashes (AC8)

- WHEN the split section is read
- THEN both current headings appear with the proposed ones of D5 and the note for NRD-329

### Requirement: Own text that fits the page

The copy MUST NOT repeat paragraphs of the two Seville pages and SHALL fit the page template without rewriting.

#### Scenario: SC11 No repeated text (AC6)

- WHEN the copy is compared with `services.ts`, `seo-local-sevilla.astro` and `diseno-web-sevilla.astro`
- THEN no run of 12 consecutive words is shared, and the sections table marks every section as own or common

#### Scenario: SC12 Length and direct answers (AC12)

- WHEN the words are counted
- THEN the stated total equals the count and is within D10, and sections 1, 5, 6 and 7 open with a paragraph of 15 to 45 words in one or two sentences

## Files

All in layer `app`.

| File                              | Action              | Task     |
| --------------------------------- | ------------------- | -------- |
| `docs/page-copy/la-rinconada.md`  | create, then extend | 1.1, 1.2 |
| `tests/la-rinconada-copy.test.js` | create, then extend | 1.1, 1.2 |

Read, not changed: `src/data/services.ts` (`disenoWeb`, `seoLocal`), `src/data/site.ts`, `src/data/service-zones.ts`, `src/data/seo-intents.ts` (`keywordOwners`), `src/pages/seo-local-sevilla.astro`, `src/pages/diseno-web-sevilla.astro`, `scripts/lib/word-count.mjs` (`countWords`), `scripts/lib/keyword-ownership.mjs` (`normaliseTerm`), `docs/blog-voice.md` (voice), `seo/estudios/2026-12-25-municipios-zona-servicio.md`.

## Interfaces

No new module: the small Markdown helpers stay inside the test file. The document has these parts, in this order, with these exact headings outside the copy block:

1. Title, then the `Estado:` line
2. `## Datos de la página`: address, title, description
3. `## Texto de la página`: the copy block of D1, with `#` and `##` inside it
4. `## Palabras`: `Total: N palabras` and `Rango propuesto: 750-1000 palabras`
5. `## Precios y de dónde salen`
6. `## Datos y fuentes`: columns Dato, Frase del texto, Fuente, Fecha de consulta
7. `## Secciones propias de La Rinconada`
8. `## Reparto de búsquedas`: split table, then the two clashes noted for NRD-329
9. `## Datos que solo puedes confirmar tú`: P1 to P5

The notes address the owner in plain Spanish. Table cells are compared after trimming, because Prettier realigns them.

## Data

None: no site data, storage or migration.

## Test plan

TDD order, all in `tests/la-rinconada-copy.test.js`, with test names starting with the ids they prove.

1. Task 1.1, failing first because the document does not exist: SC1 (AC1, AC7), SC3 (AC3, AC11) for the amounts in the copy, SC8 (AC5, AC9), SC11 (AC6) for the 12-word run, SC12 (AC12), and the copy half of SC4 (AC11) and SC7 (AC10).
2. Task 1.2, failing first because the sections do not exist: SC3 price table (AC11), SC4 and SC7 owner list (AC10, AC11), SC5 (AC2), SC9 (AC9), SC10 (AC8), SC11 sections table (AC6).

The test compares amounts with the imported data instead of typing them. The phrases it rejects as meetings in person are "en persona", "presencial", "nos vemos", "reunirnos" and "visitarte". SC2 and SC6 have no unit test: a committed test does not read git history, and invented proof is a reading judgement. QA and the reviewer check both.

Then `pnpm format` on the two files, `node --test tests/*.test.js` and `pnpm build`.

## Real-browser / e2e checks

None: there is no UI, so no UI spec either. QA reads the document against AC1 to AC12, opens the sources of F1 to F3, and confirms with `git diff --stat origin/develop...HEAD` that nothing under `src/` or `public/` changed (SC2).

## Risks

- **A price changes before the page is built.** The test fails and points to the stale amount, which is wanted. NRD-329 removes this test once the page reads its prices from `src/data`.
- **Thin demand and strong competition.** 10 searches a month and 6 dedicated pages in the first 10 results on 2026-12-25. The owner knows; NRD-748 reviews the result.
- **"seo la rinconada" moves page.** `/seo-local-sevilla/` was 18th for it on 2026-12-25, so the change of page may cost that position at first. The document tells the owner.
- **Her answers may never come.** The text is complete without them (D9).

## ADRs

Relies on 0003 (facts in `src/data`), 0006 (node:test and TDD), 0008 (Spanish copy, English code), 0012 (keyword ownership), 0015 (word budgets) and 0016 (brand suffix). No new ADR.

## Tasks

- [x] 1.1 [NRD-751 app] Page copy of La Rinconada, pending approval; tests: SC1, SC3, SC4, SC7, SC8, SC11, SC12 in `tests/la-rinconada-copy.test.js`
- [x] 1.2 [NRD-752 app] Sources, prices, search split and owner questions; tests: SC3, SC4, SC5, SC7, SC9, SC10, SC11 in `tests/la-rinconada-copy.test.js`
