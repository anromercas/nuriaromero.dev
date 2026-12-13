## MODIFIED Requirements

### Requirement: The header switches to the menu button when its text needs more room than the window has

The header SHALL show the desktop menu list and the «Reservar» bar button, and hide the menu button, only when the `<header>` content box, measured by a `@container` query in root `rem`, is at least `42.5rem` wide at viewports of 768 to 1023 px, or at least `46rem` wide from 1024 px. Otherwise it SHALL show only the logo and the menu button. At 100 % text the header MUST look and behave as before.

#### Scenario: Text at 200 % between 768 and 1280 px

- **WHEN** a public page is opened at 768, 900, 1024 or 1280 px wide with the text at 200 %, by either method
- **THEN** the header shows the logo and the menu button, both completely inside the window
- **AND** the desktop menu list and the «Reservar» bar button are not rendered, so no header control receives keyboard focus outside the window

#### Scenario: Text at 100 % and narrow widths look as before

- **WHEN** a public page is opened with the text at 100 % at 1280 and 768 px
- **THEN** the header shows the logo, the four menu items and the «Reservar» bar button as before the change, with no menu button
- **AND** at 375 and 320 px with the text at 100 % or 200 % it shows the logo and the menu button as before the change

#### Scenario: Wide window at 200 % keeps the desktop menu inside the window

- **WHEN** a public page is opened at 900, 1000, 1024, 1280, 1344, 1400, 1425 or 1440 px wide with the text at 125 %, 150 %, 175 % or 200 %, by either method
- **THEN** the logo, every menu item and the «Reservar» bar button are completely inside the window and inside the bar, or the header shows the logo and the menu button instead
- **AND** when the desktop menu is shown, every link of the opened «Servicios» dropdown is inside the window

#### Scenario: The switch mechanism is text-relative and dependency-free

- **WHEN** the header source and `package.json` are read
- **THEN** the `<header>` is a named inline-size container, and the rules that show the desktop list and bar button and hide the menu button sit inside two `@container site-header` queries: `min-width: 42.5rem` nested in `@media (min-width: 768px) and (max-width: 1023.98px)`, and `min-width: 46rem` nested in `@media (min-width: 1024px)`
- **AND** none of the switched elements carries `md:hidden`, `md:flex` or `md:inline-flex`, and `package.json` has no new dependency

#### Scenario: The drawer's booking button fits the drawer at tablet widths

- **WHEN** the drawer is opened at 900 px with the text at 200 %
- **THEN** the booking button label wraps inside the drawer width instead of overflowing it
