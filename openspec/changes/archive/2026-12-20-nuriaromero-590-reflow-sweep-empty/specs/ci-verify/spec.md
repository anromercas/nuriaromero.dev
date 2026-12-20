## ADDED Requirements

### Requirement: Verify fails when the reflow sweep did not measure every page it should

`pnpm check:reflow:dist` SHALL exit 2, and the required `verify` check SHALL fail, when the sweep finds a page of the build that does not answer with success or does not load, or is left with no page to measure; the step log SHALL name the page and the cause, or say that no page was left. Such a run SHALL never be reported as passed.

#### Scenario: A page of the build that does not load fails the check

- **WHEN** a pull request's build lists in its sitemap a non-parked page whose file is missing, so the sweep's server answers 404
- **THEN** `pnpm check:reflow:dist` exits 2, `verify` fails, and the step log holds `reflow-sweep: <page> answered HTTP 404`

#### Scenario: A sweep with no page to measure fails the check

- **WHEN** `pnpm check:reflow:dist` runs on a build whose sitemap names only parked pages and that has no `/404.html`
- **THEN** it exits 2 without starting Chrome, `verify` fails, and the step log holds `reflow-sweep: no page left to sweep`
