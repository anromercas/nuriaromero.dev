## MODIFIED Requirements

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
