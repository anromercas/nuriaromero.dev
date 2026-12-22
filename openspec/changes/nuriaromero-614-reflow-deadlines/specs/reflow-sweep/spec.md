## MODIFIED Requirements

### Requirement: The sweep fails when it did not measure every page it should

The sweep SHALL exit 2, even when a measured page overflows, when a page given with `--only` is not in the build's page list, when a page does not answer with a 2xx status or does not load within 30 seconds, when Chrome stops answering or closes, or when no page is left to measure. It SHALL name each such page and its cause on stderr, SHALL NOT report it as measured, and SHALL still measure every other page as long as Chrome keeps answering. A requested path without a trailing slash or file extension SHALL be read with the slash.

#### Scenario: A requested page that is not in the build

- **WHEN** QA runs `node scripts/reflow-sweep.mjs --only /nope/` on a build whose sitemap does not name `/nope/`
- **THEN** stderr holds the line `reflow-sweep: /nope/ is not in the build sitemap` and the line `reflow-sweep: no page left to sweep`, no table is printed, Chrome is not started and the exit code is 2

#### Scenario: A missing page next to measured pages

- **WHEN** QA runs the sweep with `--only /,/nope/` on a build where `/` is wider than the window at 320 px
- **THEN** stderr holds `reflow-sweep: /nope/ is not in the build sitemap` before anything is measured, the rows of `/` are printed and the 320 px row is marked as an overflow, stderr then holds its `OVERFLOW` line, and the exit code is 2, not 1

#### Scenario: Only parked pages with the parked skip

- **WHEN** QA runs the sweep with `--skip-parked --only /web-para-clinicas-sevilla/`
- **THEN** stderr holds the skipped-pages line naming `/web-para-clinicas-sevilla/` and the line `reflow-sweep: no page left to sweep`, Chrome is not started and the exit code is 2

#### Scenario: A page that answers an error or does not load

- **WHEN** the build's sitemap names `/gone/` but the build has no file for it, so the sweep's server answers 404, or a page does not fire its load event within 30 seconds at 320 px while Chrome keeps answering
- **THEN** no row is printed for that page (or for that page at that width), stderr holds `reflow-sweep: /gone/ answered HTTP 404` or `reflow-sweep: /slow/ did not load within 30 s at 320 px`, every other page is measured and printed, and the exit code is 2

#### Scenario: A requested page without the trailing slash

- **WHEN** QA runs the sweep with `--only /contacto` on a build whose sitemap names `/contacto/`
- **THEN** the sweep measures `/contacto/`, its rows show the path `/contacto/`, and the output and exit code are those of `--only /contacto/`

#### Scenario: The site's error page is measured

- **WHEN** the sweep visits `/404.html`, which its static server delivers with status 200
- **THEN** the page is measured and printed like any other page and is not reported as failed

#### Scenario: Pages that exist and load keep today's output

- **WHEN** QA runs the sweep, with or without `--only`, and every page it should measure is in the build, answers 2xx and loads
- **THEN** stdout, stderr and the exit code are the same as before this change

## ADDED Requirements

### Requirement: The sweep stops when Chrome stops answering

When Chrome does not answer a navigation within the 30-second load deadline, does not answer any later command within 30 seconds, or closes, the sweep SHALL stop without visiting another page. It SHALL name on stderr the page and width it was at with the cause, and every page left unmeasured at each width; SHALL print the rows already measured; SHALL leave neither Chrome nor its temporary profile behind; and SHALL exit 2, never 1.

#### Scenario: Chrome does not answer a navigation

- **WHEN** the sweep measures `/`, `/b/` and `/c/` at 320 and 375 px and Chrome does not answer the navigation to `/b/` at 320 px within 30 seconds
- **THEN** the 320 px row of `/` is printed, no other page is visited, stderr holds `reflow-sweep: stopped on /b/ at 320 px: Chrome did not answer Page.navigate within 30 s`, `reflow-sweep: not measured at 320 px: /c/` and `reflow-sweep: not measured at 375 px: /, /b/, /c/`, the exit code is 2, and that Chrome and its profile are gone

#### Scenario: Chrome closes or stops answering after a navigation

- **WHEN** Chrome closes, or stops answering, while the sweep waits for the load of `/b/` at 320 px, measures it, or prepares the next width
- **THEN** the sweep stops in the same way, its `stopped on` line names the page and width it was at (the first page of the next width when it was preparing it) and the cause (`Chrome closed the connection` or `Chrome did not answer <command> within 30 s`), the page is not reported as a slow page, and the exit code is 2, also when a measured page overflows

### Requirement: A load counts only for the visit that caused it

The sweep SHALL measure a page only after the load of its own navigation at that width. A load event that belongs to an earlier navigation SHALL NOT count.

#### Scenario: A late load while another page is being visited

- **WHEN** `/late/` misses its load deadline and its load event arrives after the sweep has navigated to `/b/`
- **THEN** the sweep keeps waiting for the load of `/b/`, and the row of `/b/` holds the measures of `/b/`

#### Scenario: A late load while the same page is visited at another width

- **WHEN** `/late/` misses its load deadline at 320 px and that load event arrives after the sweep has navigated to `/late/` at 375 px
- **THEN** the sweep keeps waiting for the load of the 375 px visit, and the 375 px row holds the measures of that visit

### Requirement: Each failure is written when it happens

The sweep SHALL write to stderr the line of each failure (a requested page missing from the build, a page that answers an error or does not load, a stop) at the moment it finds it, once, before going on.

#### Scenario: The sweep is cut before it ends

- **WHEN** a page fails and the process is killed while it is still working on a later page
- **THEN** stderr already holds the line with the failed page and its cause

### Requirement: Chrome's start has one deadline and three attempts

Each attempt to start Chrome SHALL have a single 20-second deadline for its debugging port, its tab list and its connection together. When it expires the sweep SHALL close that Chrome, delete that attempt's profile, say on stderr which step failed and try again with a new profile, up to 3 attempts in total. After the third it SHALL exit 2 naming the step, with no table. A Chrome that exits by itself at start-up SHALL fail at once with its own reason, without another attempt.

#### Scenario: Chrome never opens its debugging port

- **WHEN** Chrome starts three times and never opens its debugging port
- **THEN** each Chrome is closed and its profile deleted before the next attempt, stderr holds `reflow-sweep: Chrome start attempt 1 of 3 failed: Chrome did not expose a debugging port; retrying`, the same line for attempt 2, and `reflow-sweep: cannot start Chrome at <path>: Chrome did not expose a debugging port`, no table is printed and the exit code is 2

#### Scenario: Chrome opens the port and answers nothing

- **WHEN** Chrome opens its port but does not answer the tab list, or answers it and does not accept the connection
- **THEN** the attempt fails 20 seconds after it began, however long the port took, with `Chrome did not list its tabs` or `Chrome did not accept the debugging connection` as the step, and the next attempt is made or, after the third, the exit code is 2

### Requirement: The sweep closes Chrome before it deletes its profile

When it ends, for any reason, the sweep SHALL ask Chrome to close, wait up to 5 seconds, force it to close if it is still open, and only then delete the temporary profile, trying up to 5 times. A profile it still cannot delete SHALL be a warning with its path on stderr and SHALL NOT change the table or the exit code.

#### Scenario: A profile file is still busy

- **WHEN** Chrome ignores the request to close and a file of its profile cannot be deleted until shortly after Chrome is gone
- **THEN** the sweep forces Chrome to close, deletes the profile on a later try and writes no warning, and the table and the exit code are those of the measure

#### Scenario: The profile cannot be deleted

- **WHEN** every try to delete the profile fails after a sweep in which one page overflows and the rest fit
- **THEN** stderr holds a line that starts with `reflow-sweep: could not delete the temporary profile ` followed by its path and the reason, the table is printed and the exit code is 1
