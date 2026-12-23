## MODIFIED Requirements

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

## ADDED Requirements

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

## REMOVED Requirements

### Requirement: The NAP direct answer leaves consultor SEO en Sevilla to the home

**Reason**: it limits the rule to the NAP direct answer; the rule now reads the whole block.
**Migration**: replaced by "The NAP block leaves consultor SEO en Sevilla to the home", which keeps its scenarios and changes the last one from outside the answer to outside the block.
