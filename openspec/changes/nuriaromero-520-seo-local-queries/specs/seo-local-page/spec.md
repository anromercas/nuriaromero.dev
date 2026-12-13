## ADDED Requirements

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

The NAP section "SEO local desde La Rinconada, Sevilla" of `/seo-local-sevilla/` SHALL contain, right after its H2, one direct-answer sentence that contains "consultora SEO en La Rinconada" (or "consultor SEO en La Rinconada"). The municipality and the name in that sentence SHALL be read from the site data source, and the name, address and phone of the block SHALL keep coming from that source. Every other page that renders the NAP block, without an answer, SHALL render exactly as before.

#### Scenario: Direct answer names the consultora SEO en La Rinconada

- **WHEN** the section labelled `nap-title` of the built page is read
- **THEN** it holds one paragraph marked as a direct answer, placed before the address, whose text contains "consultora SEO en La Rinconada" or "consultor SEO en La Rinconada" and promises no position or result

#### Scenario: NAP comes from the site data source

- **WHEN** the address block of the section is read
- **THEN** it shows `SITE.name`, `SITE.address.full` and `SITE.phone` with the `tel:+${SITE.whatsapp}` link, and neither the page nor the component types the address, the phone or "La Rinconada" as a literal for the answer

#### Scenario: Other NAP blocks unchanged

- **WHEN** every page other than `/seo-local-sevilla/` that renders the NAP block is built (today `/`, `/contacto/`, `/automatizaciones/`, `/inteligencia-artificial/`, `/desarrollo-software-medida/`, `/diseno-web-sevilla/`, `/seo-para-ia/` and `/tienda-online-sevilla/`)
- **THEN** their NAP sections hold no direct-answer paragraph and their markup is unchanged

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

A check on the built site, part of `pnpm check:seo:dist`, SHALL fail with a message naming the missing item when `/seo-local-sevilla/` loses the "plan SEO" pricing H2, the La Rinconada direct answer with the site NAP, or the single "experto SEO en Sevilla" FAQ entry with its at-most-60-word answer in the visible FAQ and the FAQPage JSON-LD.

#### Scenario: Missing plan SEO heading fails

- **WHEN** the check runs on a page whose `h2#planes-title` does not contain "plan SEO", or whose pricing section misses a tier name, price or included item from `seoLocal.pricing.tiers`
- **THEN** it exits non-zero naming the pricing heading or the missing tier text

#### Scenario: Missing La Rinconada answer fails

- **WHEN** the check runs on a page whose NAP section has no direct answer with "consultora SEO en La Rinconada" or "consultor SEO en La Rinconada", or whose address block differs from `SITE`
- **THEN** it exits non-zero naming the NAP section

#### Scenario: Missing or invalid experto question fails

- **WHEN** the check runs on a page with zero or two visible questions containing "experto SEO en Sevilla", or whose answer has more than 60 words or contains "consultor SEO en Sevilla", or whose question is absent from the FAQPage JSON-LD
- **THEN** it exits non-zero naming the FAQ rule that failed

### Requirement: The page term ledger is versioned with the change

The term ledger `seo/pages/seo-local-sevilla.json` SHALL be committed with the change and SHALL hold the long-tail assignments of 2026-12-13 (`consultor seo en la rinconada`, `plan seo sevilla`, `experto seo sevilla`) as `assign` history entries dated 2026-12-13, the `cycle-open` entry of task NRD-520 dated 2026-12-13, and a `lastChange` with ref NRD-520 whose date is the change date and whose `nextMeasure` is that date plus `seo.pages.remeasureDays` (31).

#### Scenario: Ledger holds assignments, change date and next measure

- **WHEN** the owner reads `seo/pages/seo-local-sevilla.json` on the merged branch
- **THEN** its `longTail` contains the three 2026-12-13 terms after the existing two, its history keeps the 2026-12-11 entries first and then holds the three `assign` entries and the `cycle-open` of NRD-520 dated 2026-12-13 and a `change` entry with ref NRD-520, `lastChange.date` is the change date, `nextMeasure` is that date plus 31 days, and `seo-ledger.mjs check` passes

## MODIFIED Requirements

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
