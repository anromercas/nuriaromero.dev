# site-header Specification

## Purpose
Defines when the fixed site header shows its desktop menu or its menu button, so every header control stays inside the window at any text size, and how the mobile drawer follows that switch.

## Requirements

### Requirement: The header switches to the menu button when its text needs more room than the window has

The header SHALL show the desktop menu list and the «Reservar» bar button, and hide the menu button, only when the `<header>` content box, measured by a `@container` query in root `rem`, is at least `43.1rem` wide at viewports from 768 px and below 1024 px, or at least `46rem` wide from 1024 px. Otherwise it SHALL show only the logo and the menu button. At 100 % text the header MUST look and behave as before.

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
- **THEN** the `<header>` is a named inline-size container, and the rules that show the desktop list and bar button and hide the menu button sit inside two `@container site-header` queries: `min-width: 43.1rem` nested in `@media (width >= 768px) and (width < 1024px)`, and `min-width: 46rem` nested in `@media (min-width: 1024px)`, so every viewport width from 768 px, fractional or not, matches exactly one of the two bands
- **AND** the `<header>` has `0.25rem` of side padding (`md:px-1`) from 768 px and below 1024 px and `0.75rem` (`px-3`, `lg:px-3`) at other widths, so a 768 px window with a classic scrollbar up to 20 px wide still has a content box of at least `43.1rem`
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

### Requirement: The drawer's booking button keeps a button shape at any text size

The corner radius of the booking button in the mobile drawer SHALL be a fixed 24 px that does not depend on the text size, and all its text MUST stay inside the button. At 100 % text the button SHALL look like the site-wide pill. Booking buttons outside the drawer SHALL keep their full rounding.

#### Scenario: Booking button at 200 % text

- **WHEN** the drawer is open at 320 px, where the button reads «Reserva una sesión», or at 375 px, where it reads «Reserva una primera sesión», with the text at 200 %
- **THEN** its corner radius is 24 px at most and the same as at 100 % text
- **AND** every line of its text is inside the button

#### Scenario: Booking button at 100 % text

- **WHEN** the drawer is open at 320 or 375 px with the text at 100 %
- **THEN** the button is one line high and its visible corner radius is half its height, as with full rounding

### Requirement: The drawer's size caps have one source

Each cap that limits the drawer's horizontal spacing, the width of its icon buttons or the radius of its booking button SHALL be declared once, on the drawer, with a comment that states where the value comes from. Every element of the drawer that uses a cap MUST read it from there.

#### Scenario: Changing a cap

- **WHEN** the value of one of the four caps changes in its declaration
- **THEN** every element of the drawer that uses it changes with it, and no other element of the drawer holds a copy of the value
