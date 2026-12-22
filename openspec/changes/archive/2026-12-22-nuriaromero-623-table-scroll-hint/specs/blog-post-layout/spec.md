## ADDED Requirements

### Requirement: A post table that does not fit shows where it continues

A post table wider than its column SHALL show a visual hint on each side where content is still hidden, and SHALL NOT show one on a side with nothing left to see. The hint SHALL reach at least 3:1 contrast against the ground and the card surface, MUST NOT cover table text at any scroll position, and MUST NOT add scripts, elements, focus stops or announcements. A table that fits SHALL render without any hint.

#### Scenario: Content hidden to the right

- **WHEN** a reader reaches a table that does not fit at 320 px, with text at 100 % or 200 %, and has not scrolled it
- **THEN** a hint is visible on its right side only, with at least 3:1 contrast against the ground and the card surface

#### Scenario: The hint follows the scroll position

- **WHEN** the reader scrolls that table to the middle and then to the end
- **THEN** both sides show the hint in the middle, and at the end the right hint is gone and only the left one remains

#### Scenario: A table that fits is unchanged

- **WHEN** a table fits its column, on a phone or at 1280 px
- **THEN** no hint appears and the table has the same size, position and appearance as before

#### Scenario: Text stays readable at every position

- **WHEN** a table with the hint is at the start, the middle or the end of its scroll
- **THEN** the hint lies outside the area where the cells are drawn, and the visible table text keeps at least 4.5:1 contrast

#### Scenario: Keyboard and screen reader unchanged

- **WHEN** a reader reaches the table with the keyboard or a screen reader
- **THEN** the region takes one focus stop with its visible focus ring and the same role and name as before, and the hint adds no stop and no announcement

#### Scenario: The page still does not scroll sideways

- **WHEN** any post with a table is opened at 320 px with text at 200 %
- **THEN** the page has no horizontal scroll

#### Scenario: Forced colors

- **WHEN** the system forced-colors mode is active and a table does not fit
- **THEN** the hint is visible in a system colour on the same sides, and the table and its focus ring use system colours

#### Scenario: Reduced motion

- **WHEN** the reader prefers reduced motion and a table does not fit
- **THEN** the hint is shown on the same sides, with no element moving

#### Scenario: Browser without scroll-driven animations

- **WHEN** the browser does not support scroll-driven animations
- **THEN** no hint appears and the table scrolls and reads as before
