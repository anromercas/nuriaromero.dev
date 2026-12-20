## MODIFIED Requirements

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

## ADDED Requirements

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
