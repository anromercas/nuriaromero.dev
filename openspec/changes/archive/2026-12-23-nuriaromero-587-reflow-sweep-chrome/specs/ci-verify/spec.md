## ADDED Requirements

### Requirement: Verify measures the header pill and the open mobile menu at 200 %

The 200 % pass of `pnpm check:reflow:dist` SHALL also carry `--pill --drawer`, so at each of its widths every page that is not parked has its header controls measured against the pill and, where the menu button shows, its open mobile menu measured against the window and the drawer. Any of them outside SHALL fail the required `verify` check.

#### Scenario: A header control leaves the pill at 200 %

- **WHEN** a pull request makes a header control, the button that opens the mobile menu (`#mobile-menu-btn`) included, end past an edge of the header pill on a page that is not parked, with the text at 200 %
- **THEN** `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names the page, the width and the control

#### Scenario: The open mobile menu does not fit at 200 %

- **WHEN** a pull request makes the drawer leave the window, or one of its controls leave the drawer, at 320 or 375 px with the text at 200 %, with the «Servicios» submenu folded or unfolded
- **THEN** `pnpm check:reflow:dist` exits 1, `verify` fails, and the step log names the page, the width and the control

#### Scenario: The menu fits at 200 %

- **WHEN** `verify` runs on a pull request that changes no layout
- **THEN** the pass exits 0 and the whole reflow step ends within its 5-minute limit
