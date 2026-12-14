## ADDED Requirements

### Requirement: The NAP direct answer leaves consultor SEO en Sevilla to the home

check-seo-28 SHALL fail, naming the NAP section (`nap-title`), when the NAP direct answer of `/seo-local-sevilla/` contains "consultor SEO en Sevilla" or "consultora SEO en Sevilla" (case-insensitive), a term the home owns. The rule SHALL read only that direct answer.

#### Scenario: Masculine home term in the NAP answer fails

- **WHEN** the check runs on a page whose NAP direct answer contains "consultor SEO en Sevilla"
- **THEN** it exits non-zero with a message that names the NAP section (`nap-title`) and the home term

#### Scenario: Feminine home term in the NAP answer fails

- **WHEN** the check runs on a page whose NAP direct answer contains "consultora SEO en Sevilla"
- **THEN** it exits non-zero with a message that names the NAP section (`nap-title`) and the home term

#### Scenario: Published page passes unchanged

- **WHEN** the unit tests, `pnpm build` and `pnpm check:seo:dist` run on the branch, whose diff touches only `scripts/`, `tests/` and `openspec/`
- **THEN** every test and check passes, including a new test that failed before the change, and the built `/seo-local-sevilla/` is identical to the build of the branch point

#### Scenario: Home term outside the NAP answer does not fail

- **WHEN** the check runs on a page that links to the home with the text "consultor SEO en Sevilla" outside the NAP direct answer, and whose NAP direct answer does not contain the term
- **THEN** the NAP rule reports no failure
