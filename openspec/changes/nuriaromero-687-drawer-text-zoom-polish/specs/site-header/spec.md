## ADDED Requirements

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
