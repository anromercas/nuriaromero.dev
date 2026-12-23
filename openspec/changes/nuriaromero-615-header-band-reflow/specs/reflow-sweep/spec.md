## MODIFIED Requirements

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

### Requirement: The sweep also measures the open details with `--open-details`

With `--open-details` the sweep SHALL measure every page twice at each width, with its `details` elements as loaded and with all of them open, and SHALL report the wider of the two measures in the page's row. Header and pill measures SHALL be taken with the `details` closed again. Without the flag nothing is opened and the output is the same as before the flag existed.

#### Scenario: An open answer that widens the page

- **WHEN** the sweep runs with `--open-details` on a build where `/automatizaciones/` fits at 320 px with its answers closed and is 326 px wide with them open
- **THEN** the row of `/automatizaciones/` at 320 px is marked as an overflow, stderr holds `reflow-sweep: OVERFLOW /automatizaciones/ at 320 px, text 200 %: page 326/320` and the exit code is 1

#### Scenario: The flag is not given

- **WHEN** the sweep runs without `--open-details`
- **THEN** no `details` element is opened, and the rows and the exit code are those of the page as loaded

## ADDED Requirements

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
