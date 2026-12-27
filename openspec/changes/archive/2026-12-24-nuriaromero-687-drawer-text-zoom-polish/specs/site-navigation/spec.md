## ADDED Requirements

### Requirement: The drawer's Servicios button is clear to screen reader and keyboard users

The button that unfolds "Servicios" in the mobile drawer SHALL have the accessible name «Submenú de Servicios» whether the submenu is folded or unfolded, and SHALL expose the state with `aria-expanded`. With the keyboard, the focused control SHALL always show an outline or a shadow and stay inside the visible part of the drawer. The links of a folded submenu MUST NOT receive focus.

#### Scenario: One name in both states

- **WHEN** a screen reader user reaches the Servicios button with the submenu folded and then unfolded
- **THEN** its accessible name is «Submenú de Servicios» both times, with the state collapsed and then expanded

#### Scenario: Unfolding and folding with the keyboard at 200 % text

- **WHEN** a keyboard user, with the text at 200 % at 320 or 375 px, reaches the Servicios button with Tab, unfolds the submenu, goes through its links, returns to the button and folds it
- **THEN** at every step the focused control shows an outline or a shadow it does not have without focus, and is inside the visible part of the drawer
- **AND** the state is collapsed again, Tab goes from the button to «Casos de éxito», and Shift+Tab goes from there back to the button

#### Scenario: Touch areas of the drawer

- **WHEN** the drawer is open with the submenu unfolded at 320 or 375 px, with the text at 100 % or 200 %
- **THEN** the close button and the Servicios button measure at least 44 by 44 px, and each submenu link is at least 44 px high
