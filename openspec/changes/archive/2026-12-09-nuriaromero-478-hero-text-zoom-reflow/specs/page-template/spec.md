## ADDED Requirements

### Requirement: Template hero, closing and display text stay inside the viewport with text at 200 %

Below 768 px the template hero and closing SHALL use one explicit `minmax(0, 1fr)` column, and `.tpl-kw`, `.tpl-display` and `.tpl-answer` SHALL break a word that does not fit its line, so that at 320 and 375 px with text at 200 % neither block is wider than the viewport and its text reads in full. At 100 % text the layout SHALL NOT change.

#### Scenario: Hero at 320 and 375 px with text at 200 %

- **WHEN** QA opens any public page with the template hero at 320 or 375 px with text at 200 % and runs the reflow sweep
- **THEN** the hero, its keyword heading, its display title and its actions are no wider than the viewport, and every word of the title is visible, on several lines if needed

#### Scenario: Closing at 320 and 375 px with text at 200 %

- **WHEN** QA opens any public page with the template closing at 320 or 375 px with text at 200 %
- **THEN** the closing, its display title and its booking button are no wider than the viewport and their text reads in full

#### Scenario: Source rules pin the reflow

- **WHEN** the template reflow test reads `SeoLocalHero.astro`, `SeoLocalClosing.astro` and `src/styles/template.css`
- **THEN** the base `.hero` and `.closing-inner` rules (outside any media query) set `grid-template-columns: minmax(0, 1fr)`, the 768 px rules keep their two-column tracks, and one `template.css` rule covering `.tpl-kw`, `.tpl-display` and `.tpl-answer` sets `overflow-wrap: break-word`
- **AND** the test fails on the sources before this change

#### Scenario: Layout unchanged at 100 % text

- **WHEN** QA compares each page before and after the change at 1280 and 375 px with text at 100 %
- **THEN** content, order and layout are the same

### Requirement: The update date and the booking button wrap inside the viewport

The update date (`PageUpdated`) SHALL NOT force its label onto one line, and the booking button (`BookingButton`) SHALL be able to wrap its label onto several lines inside a width no larger than its container, keeping its markup, visible label and `aria-label`. Below 768 px the default label SHALL be one box that wraps between its words, so the icon and every word stay inside the button. At 100 % text, where both fit, they SHALL render as before.

#### Scenario: Update date at 320 and 375 px with text at 200 %

- **WHEN** QA opens a page with the update date at 320 or 375 px with text at 200 %
- **THEN** the "Actualizado:" label and its date are no wider than the viewport and read in full, on two lines if needed

#### Scenario: Booking button at 320 and 375 px with text at 200 %

- **WHEN** QA opens any public page at 320 or 375 px with text at 200 % and looks at every "Reserva una primera sesión" button
- **THEN** each button is no wider than the viewport and its whole label is visible, on several lines if needed

#### Scenario: Source rules pin the wrapping

- **WHEN** the template reflow test reads `PageUpdated.astro` and `BookingButton.astro`
- **THEN** `PageUpdated.astro` has no `white-space: nowrap`, the booking button base class contains `inline-flex` and `max-w-full` and contains neither `flex-wrap` nor `text-center`, so at 100 % text the icon and the label share one flex line as before; the default label is wrapped in `<span class="booking-label inline-flex flex-wrap justify-center gap-x-2 md:contents">`, without `min-w-0` or `text-center`, and the default label markup `Reserva una <span class="booking-first-word">primera </span>sesión` and `aria-label="Reserva una primera sesión"` are unchanged
- **AND** the test fails on the sources before this change

#### Scenario: Booking label stays inside the button with text at 200 %

- **WHEN** QA opens any public page at 375 px with text at 200 % and measures the content rectangles of every "Reserva una primera sesión" button
- **THEN** the icon and every word of the label lie inside the button and the viewport, on several centred lines if needed, and no word is cut
- **AND** at 1280 and 375 px with text at 100 % each button keeps its position, width and height from before the change
