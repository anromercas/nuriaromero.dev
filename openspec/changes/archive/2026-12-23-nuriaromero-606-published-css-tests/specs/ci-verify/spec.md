## ADDED Requirements

### Requirement: The unit suite checks the published CSS of three rules in a browser

On a built site, the unit suite SHALL measure in Chrome, on every built page that shows them and with the CSS that page loads, the header rule from 768 px and below 1024 px, the hover state of the process byline links, and the table scroll hint. Each failure MUST name the rule and the page. A check that finds no page to measure MUST fail.

#### Scenario: The published header rule covers its whole band

- **WHEN** the suite runs on a built site where, on every page with the site header at 100 % text, the menu and «Reservar» show and the menu button is hidden at 768, 1023, 1023.5 and 1024 px, the opposite holds at 767.5 px, and inside the band the switch follows the `43.1rem` width of the header
- **THEN** the header check passes

#### Scenario: A build that loses part of the header rule fails

- **WHEN** the published band drops the menu, «Reservar» or the hidden menu button, or covers other widths, such as ending at `max-width: 1023px`, starting at 800 px or using another header width
- **THEN** the header check fails and its message names the header rule

#### Scenario: Hovering a published byline link changes only its colour

- **WHEN** the suite runs on a built site where hovering each link of the process byline changes its colour and nothing else, and the underline is there at rest and on hover
- **THEN** the byline check passes

#### Scenario: A build whose hover removes the underline fails

- **WHEN** the published CSS removes the underline of those links on hover, in their own rule or in any other rule that wins over it
- **THEN** the byline check fails and its message names the process byline links

#### Scenario: The published table hint follows the scroll of its own table

- **WHEN** the suite runs on a built site where each post table that overflows draws the bar on the right at the start, on both sides in the middle and on the left at the end, bound to its own horizontal scroll, and with forced colours the bars use the system text colour, the table keeps the system colours and the focus ring uses the system highlight colour
- **THEN** the table hint check passes

#### Scenario: A build that loses the table hint or its high-contrast variant fails

- **WHEN** the published CSS drops the hint or its keyframes, binds it to another scroll, resets it with a later declaration or another rule, or loses part of its forced-colours variant
- **THEN** the table hint check fails and its message names the table scroll hint

#### Scenario: A check with no page to measure fails

- **WHEN** none of the pages given to one of the three checks has the header, a process byline link or a post table
- **THEN** that check fails, names its rule and says there was no built page to check

#### Scenario: The checks need a build and Chrome

- **WHEN** the build or Chrome is missing
- **THEN** the checks are skipped with the reason on a local run, and fail with the reason when `CI` is `true`

#### Scenario: Shared test helpers claim no criterion

- **WHEN** the helper files these checks share with other tests are read
- **THEN** they hold no criterion id and no scenario id, so only the test file of a story claims its criteria
