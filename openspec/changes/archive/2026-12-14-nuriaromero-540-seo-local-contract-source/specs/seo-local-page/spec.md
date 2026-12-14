## ADDED Requirements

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
