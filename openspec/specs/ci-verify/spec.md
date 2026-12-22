# ci-verify Specification

## Purpose
Defines the required `verify` CI job and the order of its steps (install, one build, the unit suite, then the SEO checks on that build) so the unit tests that read `dist/` really run in CI, with a contract test pinning that order and a CI-only guard that fails the suite when the build is missing.

## Requirements

### Requirement: Verify runs the unit tests on the build of the same job

The required `verify` job in `.github/workflows/ci.yml` SHALL run, in this order: `pnpm install --frozen-lockfile`, `pnpm build`, `node --test tests/*.test.js`, `pnpm check:seo:dist`, `pnpm check:reflow:dist`. It SHALL build exactly once and run the unit suite exactly once, after the build, so every test case that reads `dist/` executes against that build.

#### Scenario: Build-dependent cases execute in CI

- **WHEN** `verify` runs on a pull request to `develop`
- **THEN** the `node --test tests/*.test.js` step runs after `pnpm build`, and its log shows the `dist/` cases of `tests/font-loading.test.js` and `tests/font-assets.test.js` as passed, with no case skipped for a missing `dist/`

#### Scenario: One build, SEO checks after it

- **WHEN** the steps of `verify` are listed
- **THEN** there is exactly one `pnpm build` step, exactly one `node --test` step, exactly one `pnpm check:seo:dist` step and exactly one `pnpm check:reflow:dist` step, in the order build, unit tests, SEO checks, reflow check

### Requirement: The workflow contract test pins the order

`tests/ci-workflow.test.js` SHALL fail when the `verify` steps leave the order install, build, unit tests, SEO checks, reflow check, when `pnpm build` or `node --test` appears more than once, or when the unit tests run before the build.

#### Scenario: Tests moved back before the build

- **WHEN** the `node --test tests/*.test.js` step is placed before `pnpm build` in `ci.yml`
- **THEN** `node --test tests/ci-workflow.test.js` fails naming the order

#### Scenario: Workflow in the required order

- **WHEN** `ci.yml` runs install, build, unit tests, SEO checks and the reflow check in that order, each once
- **THEN** `node --test tests/ci-workflow.test.js` passes

#### Scenario: Reflow check dropped, duplicated or moved

- **WHEN** `ci.yml` loses the `pnpm check:reflow:dist` step, runs it twice, runs it before `pnpm build`, or drops its `timeout-minutes: 5`
- **THEN** `node --test tests/ci-workflow.test.js` fails naming the reflow step

### Requirement: Missing build fails the suite in CI only

When the unit suite runs with the environment variable `CI` set to `true`, it SHALL fail if `dist/index.html` or `dist/_astro/` is missing. Without `CI`, that check SHALL be skipped, so `node --test tests/*.test.js` keeps passing locally without `dist/`, with the `dist/` cases skipped.

#### Scenario: CI without a build

- **WHEN** `CI=true node --test tests/*.test.js` runs in a checkout with no `dist/`
- **THEN** the run fails with a message saying `pnpm build` must run before the unit tests in CI

#### Scenario: CI with a build

- **WHEN** `CI=true node --test tests/*.test.js` runs after `pnpm build`
- **THEN** the guard passes and no case is skipped for a missing `dist/`

#### Scenario: Local run without a build

- **WHEN** `node --test tests/*.test.js` runs locally without `CI` and without `dist/`
- **THEN** the guard is skipped, the `dist/` cases are skipped and the run passes

### Requirement: Verify runs the publish approval guard on pull requests

The `verify` job SHALL check out the full history and, only on `pull_request` events, run `node scripts/check-publish-approval.mjs` before `pnpm build`, with the PR base SHA, head SHA and label names passed through step `env`. The `pull_request` trigger SHALL keep `branches: [develop]` and add the `labeled` and `unlabeled` types to the default ones, so a label change re-runs `verify`.

#### Scenario: Owner adds the label to a blocked PR

- **WHEN** `verify` failed on a PR because a post became published, and the owner adds `publish-approved`
- **THEN** a new `verify` run starts on the `labeled` event and the guard step passes

#### Scenario: Guard step pinned

- **WHEN** `ci.yml` loses the guard step, its `pull_request` condition, the full-history checkout or the `labeled` type, or puts the guard after `pnpm build`
- **THEN** `node --test tests/ci-workflow.test.js` fails

#### Scenario: Push runs skip the guard

- **WHEN** `verify` runs on a push to `develop` or `main`
- **THEN** the guard step is skipped and the other steps run as before

### Requirement: Verify measures reflow at 200 % and the header pill at 150 % on the build

The `verify` job SHALL run `pnpm check:reflow:dist` on the build of the same job, within a 5-minute step timeout. The script SHALL run `scripts/reflow-sweep.mjs --header --open-details --widths 320,375,768,1024,1280 --font browser --skip-parked` once and then `scripts/reflow-sweep.mjs --header --pill --widths 1280 --font browser --text 150 --skip-parked` once. Any overflow, pill offender or start-up failure SHALL fail the required `verify` check.

#### Scenario: A non-parked page that widens the window fails the check

- **WHEN** a pull request makes `/recursos/` wider than the window at 320 px with the text at 200 %
- **THEN** `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names `/recursos/` and `320 px`

#### Scenario: An open answer that widens the window fails the check

- **WHEN** a pull request makes an open `details` of an in-focus page wider than the window at 320 px with the text at 200 %
- **THEN** the first pass of `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names the page and `320 px`

#### Scenario: A pull request that keeps the reflow passes

- **WHEN** `verify` runs on a pull request that changes no layout, on today's `develop` build where only parked pages overflow
- **THEN** `pnpm check:reflow:dist` exits 0 and the step passes

#### Scenario: A parked page that overflows does not fail the check

- **WHEN** `/web-para-clinicas-sevilla/` (parked, PRD section 5) is wider than the window at 320 px with the text at 200 %
- **THEN** `pnpm check:reflow:dist` does not sweep it, lists it as skipped, and does not fail because of it

#### Scenario: The measured text size is the one a 200 % visitor sees

- **WHEN** the first pass measures a page of a build whose root font is `106.25%`
- **THEN** Chrome's default font size is 32 px (16 px at 200 %), the `html` font size is left to the site and computes to 34 px, and rem-based media and container queries see the same sizes as in a browser whose text size is set to 200 %

#### Scenario: Time budget

- **WHEN** `verify` runs
- **THEN** the job has `timeout-minutes: 15` and the reflow step, with both passes, has `timeout-minutes: 5`, so the whole job ends within 15 minutes and the reflow measure adds at most 5

#### Scenario: Chrome that does not start fails the check with its reason

- **WHEN** Chrome cannot start on the runner
- **THEN** `pnpm check:reflow:dist` exits 2, the step and `verify` fail, and the log line names the start-up failure (the spawn error, or Chrome's exit code and its last stderr line); the check is never reported as passed

#### Scenario: No new dependency

- **WHEN** the change is complete
- **THEN** `package.json` `dependencies` and `devDependencies` are unchanged, and `ci.yml` installs no browser or driver (no `apt-get`, no browser setup action, no `npx` download): Chrome comes from the `ubuntu-latest` runner image

#### Scenario: A header that pushes the logo or the menu button out of the window fails the check

- **WHEN** a pull request lengthens the header so that the logo or the menu button ends past an edge of the window at 320, 375, 768, 1024 or 1280 px with the text at 200 %
- **THEN** `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names the width and the control (`header` line with its selector and text)

#### Scenario: A control that leaves the header pill at 150 % fails the check

- **WHEN** a pull request makes a header control, «Reservar» included, end past an edge of the header pill at 1280 px with the text at 150 %, while still inside the window
- **THEN** the second pass of `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names `1280 px` and the control (`pill` line with its selector and text)

### Requirement: Verify fails when the reflow sweep did not measure every page it should

`pnpm check:reflow:dist` SHALL exit 2, and the required `verify` check SHALL fail, when the sweep finds a page of the build that does not answer with success or does not load, or is left with no page to measure; the step log SHALL name the page and the cause, or say that no page was left. Such a run SHALL never be reported as passed.

#### Scenario: A page of the build that does not load fails the check

- **WHEN** a pull request's build lists in its sitemap a non-parked page whose file is missing, so the sweep's server answers 404
- **THEN** `pnpm check:reflow:dist` exits 2, `verify` fails, and the step log holds `reflow-sweep: <page> answered HTTP 404`

#### Scenario: A sweep with no page to measure fails the check

- **WHEN** `pnpm check:reflow:dist` runs on a build whose sitemap names only parked pages and that has no `/404.html`
- **THEN** it exits 2 without starting Chrome, `verify` fails, and the step log holds `reflow-sweep: no page left to sweep`
