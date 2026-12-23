# reflow-sweep Specification

## Purpose
A QA tool measures, on a built site, whether each public page fits the viewport at narrow widths with text at 200 %, so the text-zoom reflow stories (WCAG 2.2 AA 1.4.4 and 1.4.10) are verified with numbers in a real browser, without new dependencies and outside CI.

## Requirements

### Requirement: QA measures page width against viewport width with text at 200 %

`scripts/reflow-sweep.mjs` SHALL open every public page of a build in the installed Chrome with the text enlarged (200 % by default) and report per page and width the page width against the viewport width and up to five visible elements past it. It SHALL exit 2 naming the cause when Chrome cannot start or when it did not measure every page it should, add no dependency, and run in CI only through `check:reflow:dist`.

#### Scenario: Sweep of a build

- **WHEN** QA runs `node scripts/reflow-sweep.mjs` after `pnpm build`, without `--dist`, `--text` or `--font`
- **THEN** it sweeps `dist/` with the text at 200 % and prints one row per public page and width, at 320, 375 and 768 px unless `--widths` or `--header` is given, with the path, the width, the page width (`scrollWidth`) and the viewport width, marks every row whose page width exceeds the viewport width, and lists its overflowing elements

#### Scenario: Exit code reflects the result

- **WHEN** the sweep finishes
- **THEN** it exits 0 when it measured every page it should and every page fits, 1 when it measured every page it should and at least one page at one width is wider than the viewport, and 2 on a usage error, a missing build directory, a Chrome it cannot start, a requested page missing from the build's sitemap, a page that does not answer with success or does not load, or a run left with no page to measure, with a one-line reason on stderr; exit 2 wins over exit 1

#### Scenario: Pages come from the build's sitemap plus the 404

- **WHEN** the sweep lists the pages of a build directory whose sitemap names `/`, `/contacto/` and `/blog/x/`
- **THEN** the list is `/`, `/contacto/`, `/blog/x/` and `/404.html`, and paths outside the sitemap (such as `/informes/...`) are not swept

#### Scenario: Nothing new to install

- **WHEN** the sweep source, `package.json` and `.github/workflows/ci.yml` are read
- **THEN** every import of the sweep is a `node:` built-in or a relative module, `package.json` gains no dependency (no browser driver such as `puppeteer`, `playwright` or `chrome-launcher`), the only package script that calls the sweep is `check:reflow:dist`, and the CI workflow runs it only through `pnpm check:reflow:dist`, installing no browser

#### Scenario: Machine-readable output

- **WHEN** QA runs the sweep with `--json`
- **THEN** it prints one JSON array of `{ path, width, pageWidth, viewportWidth, overflow, offenders }` objects and the same exit code

#### Scenario: Hidden off-screen elements are not listed as offenders

- **WHEN** a page whose closed mobile drawer (`#mobile-menu`, `visibility: hidden`, translated past the right edge) overflows the viewport at 320 px because of a visible element
- **THEN** the row lists the visible element and lists neither `#mobile-menu` nor any element inside it, and the row's verdict still comes from the page width alone

#### Scenario: Chrome that exits at start-up is reported with its reason

- **WHEN** `CHROME_PATH` points to an executable that writes `FATAL: No usable sandbox!` to stderr and exits with code 1, or to a file that does not exist
- **THEN** the sweep exits 2 within seconds, prints no table, and its stderr line starts with `reflow-sweep: cannot start Chrome at <path>:` followed by the exit code and the last line Chrome wrote (`No usable sandbox!`), or by the spawn error (`ENOENT`)

#### Scenario: Chrome flags in CI

- **WHEN** the sweep starts Chrome with the environment variable `CI` set to `true`
- **THEN** Chrome gets `--no-sandbox` in addition to the usual flags, and without `CI=true` the flags are the same as before this change

### Requirement: QA checks header controls against the viewport with `--header`

With `--header` the sweep SHALL also measure every rendered control of the site header and the links of its opened «Servicios» dropdown against the viewport. A row with any of them outside the viewport SHALL be an overflow.

#### Scenario: What the header sweep measures

- **WHEN** QA runs the sweep with `--header`
- **THEN** it measures, at the text size of `--text` (200 % by default), every rendered control of the site header (links, buttons and the logo of `header.site-header`) and, after opening the «Servicios» dropdown when its button is rendered, every dropdown link, against the viewport, at 768, 1024 and 1280 px by default
- **AND** controls of any other `header` element, such as a blog post's own header, are not measured

#### Scenario: Header controls outside the viewport fail the sweep

- **WHEN** QA runs `node scripts/reflow-sweep.mjs --header` on a build whose header puts the «Reservar» bar button past the right edge at 1024 px with the text at 200 %
- **THEN** the sweep runs at 768, 1024 and 1280 px unless `--widths` is given, marks that row as an overflow, lists the header controls outside the viewport with their right edge, and exits 1
- **AND** on a build where every rendered header control and every opened «Servicios» link is inside the viewport at those widths, it exits 0, and each JSON row also carries `headerOffenders`

#### Scenario: One row per width at an intermediate size

- **WHEN** the sweep measures a sample page in Chrome with `--header --text 125`, 150 or 175 at three widths, and one header control only leaves the window from 150 %
- **THEN** it prints three rows at each size, one per width, the control marks its row at 150 and 175 % and is named, and no row is marked at 125 %

#### Scenario: An article header is not a site header

- **WHEN** the sweep runs with `--header` on a blog post whose `<article>` has its own `<header>` with a link outside the window
- **THEN** that link is not listed as a header offender, while a site header control outside the window still is, with its name

### Requirement: QA chooses how the text is doubled with `--font`

With `--font browser` the sweep SHALL enlarge the text through the browser's default font size (16 px times the `--text` percentage, 32 px at the default 200 %) instead of the `html` font size; `--font root` SHALL be the default.

#### Scenario: Text doubled through the browser font size

- **WHEN** QA runs the sweep with `--font browser`
- **THEN** Chrome's default font size is set to 32 px before each page loads and the `html` font size is left untouched, and `--font` with any value other than `root` or `browser` is a usage error (exit 2)

### Requirement: QA chooses the text size with `--text`

With `--text 100`, `--text 125`, `--text 150` or `--text 175` the sweep SHALL measure every page, and with `--header` every header control, with the text at the size a visitor sees with that browser text enlargement, counting the site's own root size. `--text 200` SHALL be the default and SHALL keep the method used before this option existed.

#### Scenario: Root method matches a visitor's browser text size

- **WHEN** QA runs the sweep with `--text 125`, `--text 150` or `--text 175` on a build whose root font is `106.25%`
- **THEN** each page is measured with an `html` font size of 21.25 px, 25.5 px or 29.75 px respectively, the size the page has in a browser whose default text size is 20, 24 or 28 px

#### Scenario: Browser method at an intermediate size

- **WHEN** QA runs the sweep with `--font browser --text 150`
- **THEN** Chrome's default font size is set to 24 px before each page loads and the `html` font size is left untouched

#### Scenario: Header sweep at an intermediate size

- **WHEN** QA runs `node scripts/reflow-sweep.mjs --header --text 125` (or 150, or 175)
- **THEN** it prints one row per page and width with whether the header controls fit the window, marks every row with a header control outside the window and lists it, exactly as the header sweep does at 200 %

#### Scenario: Default size keeps today's method

- **WHEN** QA runs the sweep without `--text`, with or without `--header` and `--font`
- **THEN** the text is enlarged exactly as before this option existed (`html { font-size: 200% }`, or a 32 px browser default with `--font browser`), and the rows, the JSON shape and the exit code are the same as before the change

#### Scenario: Unsupported text size

- **WHEN** QA runs the sweep with `--text` and no value, or a value other than 100, 125, 150, 175 or 200
- **THEN** it exits 2 with a one-line usage reason on stderr

#### Scenario: Normal text size

- **WHEN** QA runs the sweep with `--text 100`, with either `--font`
- **THEN** each page is measured with the text at the size of a visitor who enlarges nothing (17 px of `html` font size on a build whose root font is `106.25%`)

### Requirement: QA checks header controls against the header pill with `--pill`

With `--header --pill` the sweep SHALL also measure every rendered header control against the border box of its header pill and SHALL mark a row as an overflow when one of them passes an edge of the pill, naming it. `--pill` without `--header` SHALL be a usage error.

#### Scenario: Which pill and which edges are judged

- **WHEN** QA runs the sweep with `--header --pill`
- **THEN** every rendered header control (links, buttons and the logo image) is measured against the border box of its header pill, and one that passes any edge of it marks the row as an overflow and is named, even inside the window
- **AND** the pill of a control is the `nav` of the site header that contains it, or the first rendered one for a control outside every `nav`
- **AND** the opened «Servicios» panel and its links are measured against the left and right edges of the pill only

#### Scenario: A control outside the pill but inside the window

- **WHEN** QA runs `node scripts/reflow-sweep.mjs --header --pill` and at one width the «Reservar» bar button ends past the right edge of the pill while still inside the window
- **THEN** the row of that width is marked as an overflow and lists the control with its selector, its text and its left and right edges, the sweep exits 1, and the JSON row carries `pillOffenders`

#### Scenario: The opened «Servicios» panel below the pill is not an offender

- **WHEN** QA runs the sweep with `--header --pill` and the opened «Servicios» panel and its links sit below the pill
- **THEN** neither the panel nor any of its links is listed as a pill offender, and the row is not marked because of them

#### Scenario: Narrow widths check the controls the pill renders

- **WHEN** QA runs the sweep with `--header --pill --widths 320,375`
- **THEN** every control the pill renders at that width is measured against the pill (on today's header the logo and the menu button; the «Reservar» bar button whenever it is rendered), and one that passes an edge of the pill marks the row and is named

#### Scenario: Header sweep without `--pill` is unchanged

- **WHEN** QA runs the sweep with `--header` and without `--pill`
- **THEN** no control is measured against the pill, rows carry no `pillOffenders`, and the rows, the printed lines and the exit code are the same as before the change

#### Scenario: `--pill` needs `--header`

- **WHEN** QA runs the sweep with `--pill` and without `--header`
- **THEN** it exits 2 with a one-line usage reason on stderr

#### Scenario: Any menu of the header is checked

- **WHEN** the site header holds two rendered `nav` elements and at 320 or 375 px a control of either one passes an edge of its own `nav`
- **THEN** the row of that width is marked and the control is named, whichever `nav` comes first

#### Scenario: The opened «Servicios» panel past a side of the pill

- **WHEN** the opened «Servicios» panel, or one of its links, passes the left or the right edge of the pill by more than 0.5 px
- **THEN** the row of that width is marked as an overflow and the panel or link is listed as a pill offender, and the sweep exits 1

#### Scenario: Pill position in the JSON row

- **WHEN** QA runs the sweep with `--header --pill --json --widths 375,768,1024,1280`
- **THEN** each row carries `pill: { left, right }` in whole pixels, so the position of the pill can be compared between widths and builds

### Requirement: QA reads the sweep's usage with `--help`

With `--help` or `-h` anywhere in its arguments the sweep SHALL print to stdout the usage line and one line per option, covering every option it accepts, and SHALL exit 0 without reading the build directory or starting Chrome. The usage line printed with a usage error SHALL come from the same option table as the help.

#### Scenario: Help without a build or Chrome

- **WHEN** QA runs `node scripts/reflow-sweep.mjs --help` (or `-h`) in a directory with no build and with `CHROME_PATH` pointing to a missing file
- **THEN** stdout holds the usage line and every option (`--dist`, `--widths`, `--only`, `--json`, `--header`, `--pill`, `--font`, `--text`, `--help`), stderr is empty and the exit code is 0

#### Scenario: Usage error and help share one source

- **WHEN** QA runs the sweep with an unknown flag
- **THEN** it exits 2 and the usage line on stderr is the same usage line the help prints, naming every option

### Requirement: QA reads pill offenders in the header sweep's format

With `--header --pill` each pill offender SHALL be reported with the same label rule, sub-pixel tolerance, rounding and line shape as the header offenders of `--header`, so both lists read alike.

#### Scenario: Pill offender edges are whole pixels

- **WHEN** a control passes an edge of the pill and its measured left and right edges have fractions
- **THEN** its `left` and `right` in `pillOffenders` and in the printed line are those edges rounded to the nearest whole CSS pixel, while the offender test itself uses the unrounded edges

#### Scenario: Half a pixel of sub-pixel rounding is tolerated

- **WHEN** a control passes an edge of the pill by 0.5 px or less
- **THEN** it is not a pill offender, and a control that passes an edge by more than 0.5 px is one

#### Scenario: Printed pill offender line

- **WHEN** a row with pill offenders is printed without `--json`
- **THEN** each offender is a line under its row of the form `    pill <selector> "<text>"  left=<l> right=<r>` (four spaces, two spaces before `left=`), after the row's viewport and header offender lines

#### Scenario: Pill offender label

- **WHEN** a pill offender is named
- **THEN** its selector is the tag name, then `#id` when it has one, then `.` and its first class, as the header offenders are named (on today's header the «Reservar» bar button is `a.inline-flex`, told apart by its text)

### Requirement: The pill check judges only the site header

With `--header --pill` the sweep SHALL measure against the pill only the controls inside the site header, `header.site-header`, wherever it is on the page. Controls of any other `header` element on the page, such as a blog post's own header, SHALL NOT be measured against the pill.

#### Scenario: A header inside the page content is not judged against the pill

- **WHEN** QA runs the sweep with `--header --pill` on a blog post whose `<article>` has its own `<header>` with an author link outside the pill
- **THEN** that link is not listed as a pill offender and does not mark the row, while a site header control that passes the pill still marks the row and is named

#### Scenario: A page without the site header

- **WHEN** the sweep runs with `--header` on a page that has no `header.site-header`, or with `--pill` and the header has no rendered `nav`
- **THEN** it does not report the page as measured: it stops naming the page, the width and `site header not found` or `header pill not found`, and exits 2

### Requirement: The sweep skips the parked pages with `--skip-parked`

With `--skip-parked` the sweep SHALL leave out of the run every page listed in `parkedRoutes` (`src/data/seo-intents.ts`), the single source in code of the pages PRD section 5 lists as "Out of focus for now", SHALL print which pages it skipped, and its rows and exit code SHALL depend only on the other pages. Without the flag every page is swept as before.

#### Scenario: Parked pages are skipped

- **WHEN** QA runs the sweep with `--skip-parked` on a build whose sitemap names `/`, `/web-para-clinicas-sevilla/` and `/seo-para-clinicas-capilares-sevilla/`
- **THEN** only `/` and `/404.html` are swept, the output says the two parked paths were skipped, and an overflow on a parked page cannot make the sweep exit 1

#### Scenario: One source for the parked pages, matching the PRD

- **WHEN** `parkedRoutes` is compared with the paths written in PRD section 5 under "Out of focus for now" (`docs/PRD.md`)
- **THEN** both hold the same paths, `scripts/lib/seo-inventory.mjs` marks exactly those paths as `parked`, and no other parked-page list exists in `scripts/`

### Requirement: The sweep names every overflow at the end

When at least one row overflows, the sweep SHALL write to stderr, after the table, the summary lines of every overflowing row, each naming the path, the width, the text size of the run and the cause: the page width against the viewport width, every header control outside the window or the pill with its text and its edges, and the header bar that is not shown.

#### Scenario: Page and header overflows in the summary

- **WHEN** a sweep with `--header` finds `/recursos/` at 320 px with a page width of 337 and `/` at 1024 px with «Reservar» ending at 1050 px
- **THEN** stderr holds `reflow-sweep: OVERFLOW /recursos/ at 320 px, text 200 %: page 337/320` and the line `reflow-sweep: OVERFLOW / at 1024 px, text 200 %: header a.header-bar-cta "Reservar" left=990 right=1050`, and the exit code is 1
- **AND** when no row overflows, no `OVERFLOW` line is written and the exit code is 0

#### Scenario: Pill overflows in the summary

- **WHEN** a sweep with `--header --pill --text 150` finds `/` at 1280 px with «Reservar» (`a.header-bar-cta`) ending at 510 px past a header pill that ends at 500 px, inside the window
- **THEN** stderr holds `reflow-sweep: OVERFLOW / at 1280 px, text 150 %: pill a.header-bar-cta "Reservar" left=400 right=510`, with the same prefix as the page and header lines, and the exit code is 1
- **AND** a sweep without `--pill` writes no `pill` line

### Requirement: The sweep names the signal that stopped Chrome at start-up

When Chrome is stopped by a signal before exposing its debugging port, the sweep SHALL exit 2 and its stderr line SHALL name the signal and the last non-empty line Chrome wrote to stderr, or `(no output)` when it wrote none.

#### Scenario: Chrome killed by a signal at start-up

- **WHEN** Chrome writes `FATAL: No usable sandbox!` to stderr and is then stopped by `SIGTRAP` before exposing its port, or is stopped by `SIGKILL` without writing anything
- **THEN** the sweep exits 2, prints no table, and its stderr line is `reflow-sweep: cannot start Chrome at <path>: killed by SIGTRAP: FATAL: No usable sandbox!`, or `reflow-sweep: cannot start Chrome at <path>: killed by SIGKILL: (no output)`

### Requirement: The sweep always states the parked skip it applied

With `--skip-parked` the sweep SHALL write the skipped-pages line to stderr on every run, also when no page of the build is parked, so the log shows that the skip was applied.

#### Scenario: No parked page in the build

- **WHEN** QA runs the sweep with `--skip-parked` on a build whose sitemap names only `/` and `/contacto/`
- **THEN** stderr holds a line that starts with `reflow-sweep: skipped 0 parked page(s):` and names no path, and `/`, `/contacto/` and `/404.html` are swept as without the flag

### Requirement: The sweep fails when it did not measure every page it should

The sweep SHALL exit 2, even when a measured page overflows, when a page given with `--only` is not in the build's page list, when a page does not answer with a 2xx status or does not load within 30 seconds, when Chrome stops answering or closes, or when no page is left to measure. It SHALL name each such page and its cause on stderr, SHALL NOT report it as measured, and SHALL still measure every other page as long as Chrome keeps answering.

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

### Requirement: The sweep also measures the open details with `--open-details`

With `--open-details` the sweep SHALL measure every page twice at each width, with its `details` elements as loaded and with all of them open, and SHALL report the wider of the two measures in the page's row. Header and pill measures SHALL be taken with the `details` closed again. Without the flag nothing is opened and the output is the same as before the flag existed.

#### Scenario: An open answer that widens the page

- **WHEN** the sweep runs with `--open-details` on a build where `/automatizaciones/` fits at 320 px with its answers closed and is 326 px wide with them open
- **THEN** the row of `/automatizaciones/` at 320 px is marked as an overflow, stderr holds `reflow-sweep: OVERFLOW /automatizaciones/ at 320 px, text 200 %: page 326/320` and the exit code is 1

#### Scenario: The flag is not given

- **WHEN** the sweep runs without `--open-details`
- **THEN** no `details` element is opened, and the rows and the exit code are those of the page as loaded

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

### Requirement: QA checks that the header bar is shown and fits with `--bar`

With `--header --pill --bar` the sweep SHALL hide the browser's scrollbar, so a width means the same on every system, and SHALL mark a row as an overflow when the header shows the mobile menu button instead of the bar. `--bar` without `--pill` SHALL be a usage error.

#### Scenario: The mobile menu shows instead of the bar

- **WHEN** QA runs `node scripts/reflow-sweep.mjs --header --pill --bar --font browser --text 125 --widths 1024` on a build whose header shows the menu button at 1024 px at that size
- **THEN** the row is marked as an overflow, the table has the line `    bar: the mobile menu shows instead of the header bar` under it, stderr holds `reflow-sweep: OVERFLOW / at 1024 px, text 125 %: the mobile menu shows instead of the header bar`, the JSON row carries `barMissing: true` and the exit code is 1

#### Scenario: The scrollbar takes no width

- **WHEN** the sweep runs with `--bar` on a page taller than the window, on a system whose scrollbar takes 15 px
- **THEN** the page is laid out on the whole window width

#### Scenario: `--bar` needs `--pill`

- **WHEN** QA runs the sweep with `--bar` and without `--pill`, or with `--widths tablet-bar` and without `--bar`
- **THEN** it exits 2 with a one-line usage reason on stderr

#### Scenario: Sweep without `--bar` is unchanged

- **WHEN** QA runs the sweep without `--bar`, for example at 320 and 375 px with `--header --pill`
- **THEN** the menu button is measured as any other control and does not mark the row by being shown, the scrollbar is left as it is, and no row carries `barMissing`

### Requirement: QA names the narrowest windows that show the bar

With `--bar`, `--widths` SHALL also accept `tablet-bar` and `desktop-bar`: the narrowest whole window width, from 768 to 1023 px and from 1024 px, that shows the header bar at the run's text size, computed from the site's source. One of those words without `--bar`, or at a size with no such window, SHALL be a usage error.

#### Scenario: Widths taken from the header's CSS

- **WHEN** the header's thresholds are 43.1rem from 768 px and 46rem from 1024 px, its side padding there is 0.25rem and 0.75rem, and the root font is `106.25%`
- **THEN** `tablet-bar` is 768 px at 100 % and 927 px at 125 %, `desktop-bar` is 1024 px at 100 % and 125 % and 1212 px at 150 %, the rows show those numbers, and a change of threshold changes them with no other edit

#### Scenario: No window shows the bar

- **WHEN** QA runs the sweep with `--bar --text 150 --widths tablet-bar`, a size at which no window from 768 to 1023 px shows the bar
- **THEN** it exits 2 without starting Chrome, with a one-line reason on stderr that names `tablet-bar` and `150 %`

### Requirement: The tests of the CI check stay aligned with the spec

The unit suite SHALL fail when a title of the shared sweep test files cites a scenario that neither the living specs nor an open change has, and SHALL read the header's CSS blocks and thresholds through one shared helper.

#### Scenario: A title cites a retired scenario

- **WHEN** a test title of `tests/reflow-sweep.test.js`, `tests/reflow-sweep-options.test.js` or `tests/reflow-ci.test.js` names a scenario of `ci-verify` or `reflow-sweep` that no longer exists
- **THEN** the unit suite fails naming the file and the scenario

#### Scenario: One reader of the header's CSS

- **WHEN** the header tests need a CSS block or a threshold of the header component
- **THEN** they take it from the helper the sweep uses, and no header test file defines its own

### Requirement: QA checks the open mobile menu with `--drawer`

With `--header --drawer` the sweep SHALL, at every width that shows the menu button, open the mobile menu and measure the drawer against the sides of the window and each of its links and buttons against the sides of the drawer, first with the «Servicios» submenu folded and then unfolded. Anything more than 0.5 px outside SHALL mark the row as an overflow and be named.

#### Scenario: A control or the drawer does not fit

- **WHEN** QA runs `node scripts/reflow-sweep.mjs --header --drawer --font browser --widths 320` and the submenu button ends 9 px past the drawer, or the drawer starts left of the window
- **THEN** the row is marked, the control or `div#mobile-menu` is listed on a `    drawer <selector> "<text>"  left=<l> right=<r>` line and on the matching `reflow-sweep: OVERFLOW` line with page, width and text size, the JSON row carries `drawerOffenders`, and the exit code is 1

#### Scenario: Only the unfolded submenu does not fit

- **WHEN** a link of the «Servicios» submenu is wider than the drawer and everything else fits
- **THEN** the row is marked and the link is named, and links of the folded submenu are never judged

#### Scenario: Everything fits

- **WHEN** the drawer and all its controls fit in both states, even if the drawer is taller than the window
- **THEN** the row is not marked because of the drawer

#### Scenario: Widths without the menu button

- **WHEN** the desktop bar is shown at a width
- **THEN** the drawer is not opened there and the row carries an empty `drawerOffenders`

#### Scenario: The menu does not open

- **WHEN** the menu button is rendered and clicking it does not show the drawer, or the submenu does not unfold
- **THEN** the sweep stops naming the page, the width and the menu that did not open, and exits 2, never reporting the drawer as measured

#### Scenario: `--drawer` needs `--header`

- **WHEN** QA runs the sweep with `--drawer` and without `--header`
- **THEN** it exits 2 with a one-line usage reason on stderr

### Requirement: The header measures are tested in a real Chrome

The unit suite SHALL run the header, pill, panel and drawer measures of the sweep in the installed Chrome on sample pages, and each test SHALL fail when the measure misses the fault of its page. Without Chrome those tests SHALL be skipped with a reason on a local run and SHALL fail in CI.

#### Scenario: Chrome is installed

- **WHEN** the unit suite runs with Chrome available
- **THEN** the sample pages are measured by the real sweep script, with no request outside the machine

#### Scenario: No Chrome on a local run

- **WHEN** the unit suite runs without Chrome and without `CI=true`
- **THEN** these tests are reported as skipped with a reason that names Chrome, and the other tests run as before

#### Scenario: No Chrome in CI

- **WHEN** the unit suite runs with `CI=true` and without Chrome
- **THEN** these tests fail
