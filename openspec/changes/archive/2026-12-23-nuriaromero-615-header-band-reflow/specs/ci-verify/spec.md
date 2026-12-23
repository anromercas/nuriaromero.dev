## RENAMED Requirements

- FROM: `### Requirement: Verify measures reflow at 200 % and the header pill at 150 % on the build`
- TO: `### Requirement: Verify measures the reflow and the header bar on the build`

## MODIFIED Requirements

### Requirement: Verify measures the reflow and the header bar on the build

The `verify` job SHALL run `pnpm check:reflow:dist` on the build of the same job, within a 5-minute step timeout. The script SHALL measure every page that is not parked, in passes whose order does not matter, with these text sizes and window widths: 200 %: 320, 375, 768, 1024 and 1280 px; 100 %: 768 and 1024 px; 125 %: 927 and 1024 px; 150 %: 1212 px. The 200 % pass SHALL run `scripts/reflow-sweep.mjs --header --open-details --widths 320,375,768,1024,1280 --font browser --skip-parked`, to which other options may be added. The other three SHALL measure the header bar against its pill with `--header --pill --bar --font browser --skip-parked`; 927 and 1212 px are the narrowest windows that show the bar at that text size and SHALL be computed from the header's CSS, not typed in the script. Any overflow, pill offender, missing bar or start-up failure SHALL fail the required `verify` check.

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
