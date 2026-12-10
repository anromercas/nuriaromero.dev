## ADDED Requirements

### Requirement: The contact email wraps inside the viewport

The contact email link of `/contacto/` SHALL be able to break inside the address when it does not fit its line, so that at 320 and 375 px with text at 200 % it is no wider than the viewport. The LinkedIn link of the same sentence SHALL keep its current classes, and at 100 % text the layout SHALL NOT change.

#### Scenario: Email at 320 and 375 px with text at 200 %

- **WHEN** QA opens `/contacto/` at 320 or 375 px with text at 200 % and looks at the contact email
- **THEN** the email is no wider than the viewport and reads in full

#### Scenario: Only the email link gets the break rule

- **WHEN** the long-text reflow test reads `src/pages/contacto.astro`
- **THEN** the `mailto:` link class list contains `[overflow-wrap:anywhere]` and the `textLink` classes, and the LinkedIn link class is `textLink` without `[overflow-wrap:anywhere]`
- **AND** the test fails on the page before this change

#### Scenario: Contact page at 100 % unchanged

- **WHEN** QA compares `/contacto/` before and after the change at 1280 and 375 px with text at 100 %
- **THEN** content, order and layout are the same
