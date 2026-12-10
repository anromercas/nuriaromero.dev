## ADDED Requirements

### Requirement: The meta description gives my published starting rates

The post's meta description SHALL state "desde" followed by the `from` value of every tier of `disenoWeb.pricing.tiers`, naming the landing and the web of up to 5 pages, SHALL keep the row's `descriptionSignal` within 160 characters, SHALL contain no other euro amount and SHALL promise no position or result. The post's line in `public/llms.txt` SHALL state the same starting prices.

#### Scenario: Rates in the description

- **WHEN** the intent test reads the post frontmatter
- **THEN** the description contains "desde 149 €" and "desde 399 €", contains "Cuánto cuesta una página web en Sevilla", has at most 160 characters and matches no promise of positions or results
- **AND** the test fails on the description published before this change

#### Scenario: Drift between description and source fails

- **WHEN** a tier `from` of `disenoWeb.pricing.tiers` differs from the prices in the description, or the description holds a euro amount that is not a tier `from`
- **THEN** `node --test tests/price-post-intent.test.js` fails naming the differing amount, and the existing table test fails too when the body table no longer matches the tiers

#### Scenario: Title, date and body unchanged

- **WHEN** the revised post is compared with the published one
- **THEN** the title is still "¿Cuánto cuesta una página web en Sevilla? Qué influye en el precio", `updatedDate` is still 2026-12-03, and the regenerated post baseline differs from the previous one only in the post's description fields

#### Scenario: llms.txt entry gives the same rates

- **WHEN** the intent test reads the line of `public/llms.txt` that links the post
- **THEN** it contains "desde " followed by the `from` value of every tier of `disenoWeb.pricing.tiers`

#### Scenario: The owner approves the revision

- **WHEN** the PR that changes the post runs `verify`
- **THEN** the publish approval guard lists the post with reason `revised` and `verify` fails until the owner applies the `publish-approved` label, so the PR is not merged without her approval

#### Scenario: All checks pass

- **WHEN** `node --test tests/*.test.js`, `pnpm build` and `pnpm check:seo:dist` run after the baseline is regenerated
- **THEN** all pass
