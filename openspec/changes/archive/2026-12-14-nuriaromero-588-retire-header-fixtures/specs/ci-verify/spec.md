## ADDED Requirements

### Requirement: Verify measures reflow at 200 % and the header pill at 150 % on the build

The `verify` job SHALL run `pnpm check:reflow:dist` on the build of the same job, within a 5-minute step timeout. The script SHALL run `scripts/reflow-sweep.mjs --header --widths 320,375,768,1024,1280 --font browser --skip-parked` once and then `scripts/reflow-sweep.mjs --header --pill --widths 1280 --font browser --text 150 --skip-parked` once. Any overflow, pill offender or start-up failure SHALL fail the required `verify` check.

#### Scenario: A non-parked page that widens the window fails the check

- **WHEN** a pull request makes `/recursos/` wider than the window at 320 px with the text at 200 %
- **THEN** `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names `/recursos/` and `320 px`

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

## REMOVED Requirements

### Requirement: Verify measures reflow with the text at 200 % on the build

**Reason**: Its scenario "A header that pushes «Reservar» out of the window fails the check" cannot happen: with the text at 200 % the container query of 46rem hides «Reservar» at every width up to 1280 px (NRD-553 QA, NRD-588). OpenSpec cannot drop a scenario from a MODIFIED requirement, so the requirement is replaced as a whole.

**Migration**: Replaced by "Verify measures reflow at 200 % and the header pill at 150 % on the build", which keeps the other seven scenarios word for word (except that "Time budget" now says "with both passes" and "The measured text size is the one a 200 % visitor sees" now names the first pass), describes the elongated header through the logo or the menu button at 200 %, and adds the 150 % pill pass at 1280 px.
