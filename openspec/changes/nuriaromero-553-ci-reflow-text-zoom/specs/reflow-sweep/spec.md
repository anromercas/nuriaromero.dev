## MODIFIED Requirements

### Requirement: QA measures page width against viewport width with text at 200 %

`scripts/reflow-sweep.mjs` SHALL open every public page of a build (default `dist/`) in the installed Chrome with the text at 200 % unless `--text` gives another size (`html { font-size: 200% }` at the default size unless `--font` says otherwise) and report, for each page at 320, 375 and 768 px by default, the page width (`scrollWidth`) against the viewport width and up to five rendered elements (computed `visibility: visible`) that pass the viewport. When Chrome cannot start or exits before exposing its debugging port, the sweep SHALL exit 2 with a reason that names the start-up failure. It SHALL use only Node built-ins and the installed Chrome, add no dependency, and SHALL run in CI only through the `check:reflow:dist` package script (capability `ci-verify`).

#### Scenario: Sweep of a build

- **WHEN** QA runs `node scripts/reflow-sweep.mjs` after `pnpm build`
- **THEN** it prints one row per public page and width, at 320, 375 and 768 px unless `--widths` or `--header` is given, with the path, the width, the page width and the viewport width, marks every row whose page width exceeds the viewport width, and lists its overflowing elements

#### Scenario: Exit code reflects the result

- **WHEN** the sweep finishes
- **THEN** it exits 0 when every page fits, 1 when at least one page at one width is wider than the viewport, and 2 on a usage error, a missing build directory or a Chrome it cannot start, with a one-line reason on stderr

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

## ADDED Requirements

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
- **AND** a sweep without `--pill` (such as `check:reflow:dist`) writes no `pill` line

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
