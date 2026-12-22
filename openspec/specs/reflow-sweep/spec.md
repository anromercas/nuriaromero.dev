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

With `--header` the sweep SHALL also measure, at the text size of `--text` (200 % by default), every rendered header control (links, buttons and the logo) and, after opening the «Servicios» dropdown when its button is rendered, every dropdown link, against the viewport, at 768, 1024 and 1280 px by default. A row with any of them outside the viewport SHALL be an overflow.

#### Scenario: Header controls outside the viewport fail the sweep

- **WHEN** QA runs `node scripts/reflow-sweep.mjs --header` on a build whose header puts the «Reservar» bar button past the right edge at 1024 px with the text at 200 %
- **THEN** the sweep runs at 768, 1024 and 1280 px unless `--widths` is given, marks that row as an overflow, lists the header controls outside the viewport with their right edge, and exits 1
- **AND** on a build where every rendered header control and every opened «Servicios» link is inside the viewport at those widths, it exits 0, and each JSON row also carries `headerOffenders`

### Requirement: QA chooses how the text is doubled with `--font`

With `--font browser` the sweep SHALL enlarge the text through the browser's default font size (16 px times the `--text` percentage, 32 px at the default 200 %) instead of the `html` font size; `--font root` SHALL be the default.

#### Scenario: Text doubled through the browser font size

- **WHEN** QA runs the sweep with `--font browser`
- **THEN** Chrome's default font size is set to 32 px before each page loads and the `html` font size is left untouched, and `--font` with any value other than `root` or `browser` is a usage error (exit 2)

### Requirement: QA chooses the text size with `--text`

With `--text 125`, `--text 150` or `--text 175` the sweep SHALL measure every page, and with `--header` every header control, with the text at the size a visitor sees with that browser text enlargement, counting the site's own root size. `--text 200` SHALL be the default and SHALL keep the method used before this option existed.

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

- **WHEN** QA runs the sweep with `--text` and no value, or a value other than 125, 150, 175 or 200
- **THEN** it exits 2 with a one-line usage reason on stderr

### Requirement: QA checks header controls against the header pill with `--pill`

With `--header --pill` the sweep SHALL also measure every rendered header control (links, buttons and the logo image) against the border box of the header pill (`header nav`) and SHALL mark a row as an overflow when one of them passes any edge of the pill, naming it, even inside the window. The opened «Servicios» panel and its links SHALL NOT be measured against the pill. `--pill` without `--header` SHALL be a usage error.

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

With `--header --pill` the sweep SHALL measure against the pill only the controls inside the site header, the `header` element that contains the pill (`header nav`). Controls of any other `header` element on the page, such as a blog post's own header, SHALL NOT be measured against the pill.

#### Scenario: A header inside the page content is not judged against the pill

- **WHEN** QA runs the sweep with `--header --pill` on a blog post whose `<article>` has its own `<header>` with an author link outside the pill
- **THEN** that link is not listed as a pill offender and does not mark the row, while a site header control that passes the pill still marks the row and is named

### Requirement: The sweep skips the parked pages with `--skip-parked`

With `--skip-parked` the sweep SHALL leave out of the run every page listed in `parkedRoutes` (`src/data/seo-intents.ts`), the single source in code of the pages PRD section 5 lists as "Out of focus for now", SHALL print which pages it skipped, and its rows and exit code SHALL depend only on the other pages. Without the flag every page is swept as before.

#### Scenario: Parked pages are skipped

- **WHEN** QA runs the sweep with `--skip-parked` on a build whose sitemap names `/`, `/web-para-clinicas-sevilla/` and `/seo-para-clinicas-capilares-sevilla/`
- **THEN** only `/` and `/404.html` are swept, the output says the two parked paths were skipped, and an overflow on a parked page cannot make the sweep exit 1

#### Scenario: One source for the parked pages, matching the PRD

- **WHEN** `parkedRoutes` is compared with the paths written in PRD section 5 under "Out of focus for now" (`docs/PRD.md`)
- **THEN** both hold the same paths, `scripts/lib/seo-inventory.mjs` marks exactly those paths as `parked`, and no other parked-page list exists in `scripts/`

### Requirement: The sweep names every overflow at the end

When at least one row overflows, the sweep SHALL write to stderr, after the table, one summary line per overflowing row naming the path, the width and the cause: the page width against the viewport width, and every header control outside the window with its text and its edges.

#### Scenario: Page and header overflows in the summary

- **WHEN** a sweep with `--header` finds `/recursos/` at 320 px with a page width of 337 and `/` at 1024 px with «Reservar» ending at 1050 px
- **THEN** stderr holds `reflow-sweep: OVERFLOW /recursos/ at 320 px: page 337/320` and the line `reflow-sweep: OVERFLOW / at 1024 px: header a.header-bar-cta "Reservar" left=990 right=1050`, and the exit code is 1
- **AND** when no row overflows, no `OVERFLOW` line is written and the exit code is 0

#### Scenario: Pill overflows in the summary

- **WHEN** a sweep with `--header --pill` finds `/` at 1280 px with «Reservar» (`a.header-bar-cta`) ending at 510 px past a header pill that ends at 500 px, inside the window
- **THEN** stderr holds `reflow-sweep: OVERFLOW / at 1280 px: pill a.header-bar-cta "Reservar" left=400 right=510`, with the same prefix as the page and header lines, and the exit code is 1
- **AND** a sweep without `--pill` (such as the first pass of `check:reflow:dist`) writes no `pill` line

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

The sweep SHALL exit 2, even when a measured page overflows, when a page given with `--only` is not in the build's page list, when a page does not answer with a 2xx status or does not load within 30 seconds, or when no page is left to measure. It SHALL name each such page and its cause on stderr, SHALL NOT report it as measured, and SHALL still measure every other page. A requested path without a trailing slash or file extension SHALL be read with the slash.

#### Scenario: A requested page that is not in the build

- **WHEN** QA runs `node scripts/reflow-sweep.mjs --only /nope/` on a build whose sitemap does not name `/nope/`
- **THEN** stderr holds the line `reflow-sweep: /nope/ is not in the build sitemap` and the line `reflow-sweep: no page left to sweep`, no table is printed, Chrome is not started and the exit code is 2

#### Scenario: A missing page next to measured pages

- **WHEN** QA runs the sweep with `--only /,/nope/` on a build where `/` is wider than the window at 320 px
- **THEN** the rows of `/` are printed and the 320 px row is marked as an overflow, stderr holds its `OVERFLOW` line and then `reflow-sweep: /nope/ is not in the build sitemap`, and the exit code is 2, not 1

#### Scenario: Only parked pages with the parked skip

- **WHEN** QA runs the sweep with `--skip-parked --only /web-para-clinicas-sevilla/`
- **THEN** stderr holds the skipped-pages line naming `/web-para-clinicas-sevilla/` and the line `reflow-sweep: no page left to sweep`, Chrome is not started and the exit code is 2

#### Scenario: A page that answers an error or does not load

- **WHEN** the build's sitemap names `/gone/` but the build has no file for it, so the sweep's server answers 404, or a page does not fire its load event within 30 seconds at 320 px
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
- **THEN** the row of `/automatizaciones/` at 320 px is marked as an overflow, stderr holds `reflow-sweep: OVERFLOW /automatizaciones/ at 320 px: page 326/320` and the exit code is 1

#### Scenario: The flag is not given

- **WHEN** the sweep runs without `--open-details`
- **THEN** no `details` element is opened, and the rows and the exit code are those of the page as loaded
