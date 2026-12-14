## MODIFIED Requirements

### Requirement: The header switches to the menu button when its text needs more room than the window has

The header SHALL show the desktop menu list and the «Reservar» bar button, and hide the menu button, only when the `<header>` content box, measured by a `@container` query in root `rem`, is at least `43.1rem` wide at viewports from 768 px and narrower than 1024 px, or at least `46rem` wide from 1024 px. The two viewport ranges MUST meet at 1024 px so that every viewport width from 768 px, fractional or not, falls in exactly one of them. From 768 px and below 1024 px the `<header>` SHALL keep `0.25rem` of side padding, and `0.75rem` at other widths, so a 768 px window with a classic scrollbar up to 20 px wide still shows the desktop menu at 100 % text. Otherwise it SHALL show only the logo and the menu button. At 100 % text the header MUST look and behave as before.

#### Scenario: Text at 200 % between 768 and 1280 px

- **WHEN** a public page is opened at 768, 900, 1024 or 1280 px wide with the text at 200 %, by either method
- **THEN** the header shows the logo and the menu button, both completely inside the window
- **AND** the desktop menu list and the «Reservar» bar button are not rendered, so no header control receives keyboard focus outside the window

#### Scenario: Text at 100 % and narrow widths look as before

- **WHEN** a public page is opened with the text at 100 % at 1280, 1024 and 768 px
- **THEN** the header shows the logo, the four menu items and the «Reservar» bar button as before the change, with no menu button
- **AND** at 375 and 320 px with the text at 100 % or 200 % it shows the logo and the menu button as before the change

#### Scenario: Wide window at 200 % keeps the desktop menu inside the window

- **WHEN** a public page is opened at 900, 1000, 1024, 1280, 1344, 1400, 1425 or 1440 px wide with the text at 125 %, 150 %, 175 % or 200 %, by either method
- **THEN** the logo, every menu item and the «Reservar» bar button are completely inside the window and inside the bar, or the header shows the logo and the menu button instead
- **AND** when the desktop menu is shown, every link of the opened «Servicios» dropdown is inside the window

#### Scenario: The switch mechanism is text-relative and dependency-free

- **WHEN** the header source and `package.json` are read
- **THEN** the `<header>` is a named inline-size container, and the rules that show the desktop list and bar button and hide the menu button sit inside two `@container site-header` queries: `min-width: 43.1rem` nested in `@media (width >= 768px) and (width < 1024px)`, and `min-width: 46rem` nested in `@media (min-width: 1024px)`
- **AND** none of the switched elements carries `md:hidden`, `md:flex` or `md:inline-flex`, and `package.json` has no new dependency

#### Scenario: The drawer's booking button fits the drawer at tablet widths

- **WHEN** the drawer is opened at 900 px with the text at 200 %
- **THEN** the booking button label wraps inside the drawer width instead of overflowing it

#### Scenario: A fractional zoomed width between 1023 and 1024 px shows the desktop menu

- **WHEN** a browser zoom leaves the viewport at a fractional width between 1023 and 1024 px, such as 1023.5 px, with the text at 100 %, on any public page
- **THEN** the header shows the logo, the four menu items and the «Reservar» bar button, with no menu button, as it does at 1024 px

#### Scenario: A 20 px classic scrollbar at 768 px keeps the desktop menu

- **WHEN** a public page is opened in a 768 px window with a 20 px classic scrollbar and the text at 100 %
- **THEN** the header shows the logo, the four menu items and the «Reservar» bar button, with no menu button

#### Scenario: A shown desktop menu fits inside the bar from 768 to 1439 px

- **WHEN** a public page is opened at a window from 768 to 1439 px wide with the text at any size from 100 % to 200 %, by either method, and the header shows the desktop menu
- **THEN** the logo, every menu item and the «Reservar» bar button end inside the bar's content box, so none of them overlaps the bar's own padding or its rounded edge
