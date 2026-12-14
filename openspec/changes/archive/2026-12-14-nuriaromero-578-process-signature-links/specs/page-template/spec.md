## ADDED Requirements

### Requirement: Process byline links are underlined and show the template focus ring

Every link in the byline of the process block (`SeoLocalProcess`, slot `byline`) SHALL be underlined at rest and on hover with the underline colour and offset of the template text link (`.tpl-link`), SHALL show on keyboard focus the template link outline (2 px `sky-signal`, 4 px offset, `0.25rem` corners) around every line it occupies, SHALL show no outline after a mouse click, and SHALL keep its colour at rest.

#### Scenario: Keyboard focus on a byline link

- **WHEN** a keyboard user tabs to a byline link of the process block
- **THEN** the link shows a 2 px solid `sky-signal` outline 4 px away from the text with `0.25rem` corners, the same values as `.tpl-link:focus-visible`

#### Scenario: Mouse click on a byline link

- **WHEN** a mouse user clicks a byline link and it takes focus
- **THEN** no outline is drawn, as for `.tpl-link`, because the outline is set only on `:focus-visible`

#### Scenario: Every byline link of the built site

- **WHEN** the built site is read and every page whose process block has links in its byline is checked
- **THEN** each of those links is styled by the byline focus rule, and its colour without focus is `var(--sky-accent)`, as before the change

#### Scenario: Byline links at rest are underlined

- **WHEN** a page with byline links is shown with no hover and no focus
- **THEN** each byline link is underlined with `rgb(var(--sky-signal-rgb) / 0.7)` and an underline offset of `0.3em`, the values of `.tpl-link`

#### Scenario: Hover keeps the underline

- **WHEN** the pointer is over a byline link and its colour changes to `var(--text-strong)`
- **THEN** the link is still underlined

#### Scenario: A byline link that wraps

- **WHEN** a byline link occupies two lines at 320 px and takes keyboard focus
- **THEN** the outline follows the link text on each of its lines, not one box spanning both lines, because the link stays an inline box (no `display` change)
