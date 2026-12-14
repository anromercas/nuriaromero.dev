# reflow-sweep Specification

## Purpose
A QA tool measures, on a built site, whether each public page fits the viewport at narrow widths with text at 200 %, so the text-zoom reflow stories (WCAG 2.2 AA 1.4.4 and 1.4.10) are verified with numbers in a real browser, without new dependencies and outside CI.

## Requirements

### Requirement: QA measures page width against viewport width with text at 200 %

`scripts/reflow-sweep.mjs` SHALL open every public page of a build (default `dist/`) in the installed Chrome with the text at 200 % (`html { font-size: 200% }` unless `--font` says otherwise) and report, for each page at 320, 375 and 768 px by default, the page width (`scrollWidth`) against the viewport width and up to five elements that pass the viewport. It SHALL use only Node built-ins and the installed Chrome, add no dependency, and SHALL NOT run in CI.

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

- **WHEN** the sweep source is read
- **THEN** every import is a `node:` built-in, `package.json` dependencies are unchanged, and the CI workflow does not call the sweep

#### Scenario: Machine-readable output

- **WHEN** QA runs the sweep with `--json`
- **THEN** it prints one JSON array of `{ path, width, pageWidth, viewportWidth, overflow, offenders }` objects and the same exit code

### Requirement: QA checks header controls against the viewport with `--header`

With `--header` the sweep SHALL also measure every rendered header control (links, buttons and the logo) and, after opening the «Servicios» dropdown when its button is rendered, every dropdown link, against the viewport, at 768, 1024 and 1280 px by default. A row with any of them outside the viewport SHALL be an overflow.

#### Scenario: Header controls outside the viewport fail the sweep

- **WHEN** QA runs `node scripts/reflow-sweep.mjs --header` on a build whose header puts the «Reservar» bar button past the right edge at 1024 px with the text at 200 %
- **THEN** the sweep runs at 768, 1024 and 1280 px unless `--widths` is given, marks that row as an overflow, lists the header controls outside the viewport with their right edge, and exits 1
- **AND** on a build where every rendered header control and every opened «Servicios» link is inside the viewport at those widths, it exits 0, and each JSON row also carries `headerOffenders`

### Requirement: QA chooses how the text is doubled with `--font`

With `--font browser` the sweep SHALL double the text through the browser's default font size instead of the `html` font size; `--font root` SHALL be the default.

#### Scenario: Text doubled through the browser font size

- **WHEN** QA runs the sweep with `--font browser`
- **THEN** Chrome's default font size is set to 32 px before each page loads and the `html` font size is left untouched, and `--font` with any value other than `root` or `browser` is a usage error (exit 2)
