## MODIFIED Requirements

### Requirement: QA checks header controls against the viewport with `--header`

With `--header` the sweep SHALL also measure, at the text size of `--text` (200 % by default), every rendered control of the site header (links, buttons and the logo of `header.site-header`) and, after opening the «Servicios» dropdown when its button is rendered, every dropdown link, against the viewport, at 768, 1024 and 1280 px by default. A row with any of them outside the viewport SHALL be an overflow. Controls of any other `header` element, such as a blog post's own header, SHALL NOT be measured.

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

### Requirement: QA checks header controls against the header pill with `--pill`

With `--header --pill` the sweep SHALL also measure every rendered header control (links, buttons and the logo image) against the border box of its header pill and SHALL mark a row as an overflow when one of them passes any edge of the pill, naming it, even inside the window. The pill of a control SHALL be the `nav` of the site header that contains it, or the first rendered one for a control outside every `nav`. The opened «Servicios» panel and its links SHALL be measured against the left and right edges of the pill only. `--pill` without `--header` SHALL be a usage error.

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

### Requirement: The pill check judges only the site header

With `--header --pill` the sweep SHALL measure against the pill only the controls inside the site header, `header.site-header`, wherever it is on the page. Controls of any other `header` element on the page, such as a blog post's own header, SHALL NOT be measured against the pill.

#### Scenario: A header inside the page content is not judged against the pill

- **WHEN** QA runs the sweep with `--header --pill` on a blog post whose `<article>` has its own `<header>` with an author link outside the pill
- **THEN** that link is not listed as a pill offender and does not mark the row, while a site header control that passes the pill still marks the row and is named

#### Scenario: A page without the site header

- **WHEN** the sweep runs with `--header` on a page that has no `header.site-header`, or with `--pill` and the header has no rendered `nav`
- **THEN** it does not report the page as measured: it stops naming the page, the width and `site header not found` or `header pill not found`, and exits 2

## ADDED Requirements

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
