# site-header Specification

## Purpose
Defines when the fixed site header shows its desktop menu or its menu button, so every header control stays inside the window at any text size, and how the mobile drawer follows that switch.

## Requirements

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

### Requirement: The drawer follows the header switch

The mobile drawer SHALL open from the menu button wherever the header shows it, keep keyboard focus inside while open and close on Escape returning focus to the button. When the menu button stops being rendered (the header switched to the desktop menu because the window or the text size changed), an open drawer SHALL close and release the page scroll lock. This MUST keep working after a View Transitions navigation.

#### Scenario: Drawer at 900 px with text at 200 %

- **WHEN** the menu button is activated at 900 px with the text at 200 %
- **THEN** the drawer opens, Tab and Shift+Tab keep focus inside it, and Escape closes it and returns focus to the menu button

#### Scenario: Switching back to the desktop menu closes the drawer

- **WHEN** the drawer is open and the text size goes back to 100 % or the window widens until the header shows the desktop menu
- **THEN** the drawer and its overlay close and `overflow-hidden` is removed from `<html>` and `<body>`

#### Scenario: The close-on-switch survives a client-side navigation

- **WHEN** the visitor navigates to another page through View Transitions, opens the drawer there and the header then switches to the desktop menu
- **THEN** the drawer closes and the page scroll lock is released

#### Scenario: Focus lands on the logo when the drawer closes by itself

- **WHEN** keyboard focus is inside the open drawer and the header switches to the desktop menu
- **THEN** focus moves to the header logo link, never to `<body>`
- **AND** when focus was outside the drawer at that moment, it is not moved
