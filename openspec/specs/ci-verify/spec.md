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

#### Scenario: Publishing runs skip the guard

- **WHEN** `verify` runs on the pull request from `develop` to `main`
- **THEN** the guard step is skipped and the other steps run as before

### Requirement: Verify measures the reflow and the header bar on the build

The `verify` job SHALL run `pnpm check:reflow:dist` on the build of the same job, within a 5-minute step timeout, measuring every page that is not parked in passes whose order does not matter. Any overflow, pill offender, missing bar or start-up failure SHALL fail the required `verify` check.

#### Scenario: The passes measure these text sizes and widths

- **WHEN** the passes of `check:reflow:dist` are read
- **THEN** they measure 200 %: 320, 375, 768, 1024 and 1280 px; 100 %: 768 and 1024 px; 125 %: 927 and 1024 px; 150 %: 1212 px
- **AND** the 200 % pass runs `scripts/reflow-sweep.mjs --header --open-details --widths 320,375,768,1024,1280 --font browser --skip-parked`, to which other options may be added
- **AND** the other three measure the header bar against its pill with `--header --pill --bar --font browser --skip-parked`, and 927 and 1212 px, the narrowest windows that show the bar at that text size, are computed from the header's CSS, not typed in the script

#### Scenario: A non-parked page that widens the window fails the check

- **WHEN** a pull request makes `/recursos/` wider than the window at 320 px with the text at 200 %
- **THEN** `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names `/recursos/` and `320 px`

#### Scenario: An open answer that widens the window fails the check

- **WHEN** a pull request makes an open `details` of an in-focus page wider than the window at 320 px with the text at 200 %
- **THEN** the 200 % pass of `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names the page and `320 px`

#### Scenario: A pull request that keeps the reflow passes

- **WHEN** `verify` runs on a pull request that changes no layout, on today's `develop` build where only parked pages overflow
- **THEN** `pnpm check:reflow:dist` exits 0 and the step passes

#### Scenario: A parked page that overflows does not fail the check

- **WHEN** `/web-para-clinicas-sevilla/` (parked, PRD section 5) is wider than the window at 320 px with the text at 200 %
- **THEN** `pnpm check:reflow:dist` does not sweep it, lists it as skipped, and does not fail because of it

#### Scenario: The measured text size is the one a 200 % visitor sees

- **WHEN** the 200 % pass measures a page of a build whose root font is `106.25%`
- **THEN** Chrome's default font size is 32 px (16 px at 200 %), the `html` font size is left to the site and computes to 34 px, and rem-based media and container queries see the same sizes as in a browser whose text size is set to 200 %

#### Scenario: Time budget

- **WHEN** `verify` runs
- **THEN** the job has `timeout-minutes: 15` and the reflow step, with all its passes, has `timeout-minutes: 5`, so the whole job ends within 15 minutes and the reflow measure adds at most 5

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

- **WHEN** a pull request makes a header control, «Reservar» included, end past an edge of the header pill at the narrowest window that shows the bar with the text at 150 % (1212 px today), while still inside the window
- **THEN** `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names the width, `text 150 %` and the control (`pill` line with its selector and text)

#### Scenario: A control that leaves the bar on a tablet or at 1024 px fails the check

- **WHEN** a pull request makes a control of the visible header bar end past an edge of the header pill at 768 or 1024 px with the text at 100 %, or at 927 or 1024 px with the text at 125 %
- **THEN** `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names the width, the text size and the control

#### Scenario: The mobile menu where the bar is measured fails the check

- **WHEN** a pull request makes the header show the mobile menu button instead of the bar at one of the widths and text sizes measured for the bar
- **THEN** `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names the width and the text size

#### Scenario: Passes reordered or missing

- **WHEN** the passes of `check:reflow:dist` are reordered without removing any
- **THEN** the unit suite passes
- **AND** when a pass is missing, the unit suite fails naming its text size and the widths that are no longer measured

#### Scenario: The documents say what CI measures

- **WHEN** a maintainer reads CLAUDE.md, the comment of the header component and this requirement
- **THEN** the three state the same text sizes and widths that the check measures, and the name of the CI step cites no percentage

### Requirement: Verify fails when the reflow sweep did not measure every page it should

`pnpm check:reflow:dist` SHALL exit 2, and the required `verify` check SHALL fail, when the sweep finds a page of the build that does not answer with success or does not load, or is left with no page to measure; the step log SHALL name the page and the cause, or say that no page was left. Such a run SHALL never be reported as passed.

#### Scenario: A page of the build that does not load fails the check

- **WHEN** a pull request's build lists in its sitemap a non-parked page whose file is missing, so the sweep's server answers 404
- **THEN** `pnpm check:reflow:dist` exits 2, `verify` fails, and the step log holds `reflow-sweep: <page> answered HTTP 404`

#### Scenario: A sweep with no page to measure fails the check

- **WHEN** `pnpm check:reflow:dist` runs on a build whose sitemap names only parked pages and that has no `/404.html`
- **THEN** it exits 2 without starting Chrome, `verify` fails, and the step log holds `reflow-sweep: no page left to sweep`

### Requirement: The unit suite checks the published CSS of three rules in a browser

On a built site, the unit suite SHALL measure in Chrome, on every built page that shows them and with the CSS that page loads, the header rule from 768 px and below 1024 px, the hover state of the process byline links, and the table scroll hint. Each failure MUST name the rule and the page. A check that finds no page to measure MUST fail.

#### Scenario: The published header rule covers its whole band

- **WHEN** the suite runs on a built site where, on every page with the site header at 100 % text, the menu and «Reservar» show and the menu button is hidden at 768, 1023, 1023.5 and 1024 px, the opposite holds at 767.5 px, and inside the band the switch follows the `43.1rem` width of the header
- **THEN** the header check passes

#### Scenario: A build that loses part of the header rule fails

- **WHEN** the published band drops the menu, «Reservar» or the hidden menu button, or covers other widths, such as ending at `max-width: 1023px`, starting at 800 px or using another header width
- **THEN** the header check fails and its message names the header rule

#### Scenario: Hovering a published byline link changes only its colour

- **WHEN** the suite runs on a built site where hovering each link of the process byline changes its colour and nothing else, and the underline is there at rest and on hover
- **THEN** the byline check passes

#### Scenario: A build whose hover removes the underline fails

- **WHEN** the published CSS removes the underline of those links on hover, in their own rule or in any other rule that wins over it
- **THEN** the byline check fails and its message names the process byline links

#### Scenario: The published table hint follows the scroll of its own table

- **WHEN** the suite runs on a built site where each post table that overflows draws the bar on the right at the start, on both sides in the middle and on the left at the end, bound to its own horizontal scroll, and with forced colours the bars use the system text colour, the table keeps the system colours and the focus ring uses the system highlight colour
- **THEN** the table hint check passes

#### Scenario: A build that loses the table hint or its high-contrast variant fails

- **WHEN** the published CSS drops the hint or its keyframes, binds it to another scroll, resets it with a later declaration or another rule, or loses part of its forced-colours variant
- **THEN** the table hint check fails and its message names the table scroll hint

#### Scenario: A check with no page to measure fails

- **WHEN** none of the pages given to one of the three checks has the header, a process byline link or a post table
- **THEN** that check fails, names its rule and says there was no built page to check

#### Scenario: The checks need a build and Chrome

- **WHEN** the build or Chrome is missing
- **THEN** the checks are skipped with the reason on a local run, and fail with the reason when `CI` is `true`

#### Scenario: Shared test helpers claim no criterion

- **WHEN** the helper files these checks share with other tests are read
- **THEN** they hold no criterion id and no scenario id, so only the test file of a story claims its criteria

### Requirement: Verify measures the header pill and the open mobile menu at 200 %

The 200 % pass of `pnpm check:reflow:dist` SHALL also carry `--pill --drawer`, so at each of its widths every page that is not parked has its header controls measured against the pill and, where the menu button shows, its open mobile menu measured against the window and the drawer. Any of them outside SHALL fail the required `verify` check.

#### Scenario: A header control leaves the pill at 200 %

- **WHEN** a pull request makes a header control, the button that opens the mobile menu (`#mobile-menu-btn`) included, end past an edge of the header pill on a page that is not parked, with the text at 200 %
- **THEN** `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names the page, the width and the control

#### Scenario: The open mobile menu does not fit at 200 %

- **WHEN** a pull request makes the drawer leave the window, or one of its controls leave the drawer, at 320 or 375 px with the text at 200 %, with the «Servicios» submenu folded or unfolded
- **THEN** `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names the page, the width and the control

#### Scenario: The menu fits at 200 %

- **WHEN** `verify` runs on a pull request that changes no layout
- **THEN** the pass exits 0 and the whole reflow step ends within its 5-minute limit
