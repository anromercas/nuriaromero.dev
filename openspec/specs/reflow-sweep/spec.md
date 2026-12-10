# reflow-sweep Specification

## Purpose
A QA tool measures, on a built site, whether each public page fits the viewport at narrow widths with text at 200 %, so the text-zoom reflow stories (WCAG 2.2 AA 1.4.4 and 1.4.10) are verified with numbers in a real browser, without new dependencies and outside CI.

## Requirements

### Requirement: QA measures page width against viewport width with text at 200 %

`scripts/reflow-sweep.mjs` SHALL open every public page of a build (default `dist/`) in the installed Chrome with `html { font-size: 200% }` and report, for each page at 320 and 375 px by default, the page width (`scrollWidth`) against the viewport width and up to five elements that pass the viewport. It SHALL use only Node built-ins and the installed Chrome, add no dependency, and SHALL NOT run in CI.

#### Scenario: Sweep of a build

- **WHEN** QA runs `node scripts/reflow-sweep.mjs` after `pnpm build`
- **THEN** it prints one row per public page and width with the path, the width, the page width and the viewport width, marks every row whose page width exceeds the viewport width, and lists its overflowing elements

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
