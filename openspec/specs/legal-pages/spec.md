# legal-pages Specification

## Purpose
The legal pages (`/aviso-legal/`, `/privacidad/`, `/cookies/`) render their unchanged legal text readable inside the viewport at every supported width and text size.

## Requirements

### Requirement: Legal text wraps inside the viewport with text at 200 %

`LegalLayout` SHALL let its H1 and the legal content (`.entry-content`) break a word that does not fit its line, so that at 320 and 375 px with text at 200 % no email, web address or heading of a legal page is wider than the viewport. The legal text and the legal page files SHALL NOT change, and at 100 % text the layout SHALL NOT change.

#### Scenario: Emails, web address and headings at 320 and 375 px

- **WHEN** QA opens `/aviso-legal/`, `/privacidad/` or `/cookies/` at 320 or 375 px with text at 200 % and runs the reflow sweep
- **THEN** no email (as text or link), web address or heading is wider than the viewport, and each reads in full, on several lines if needed

#### Scenario: The legal H1 at 320 and 375 px

- **WHEN** QA opens a legal page at 320 or 375 px with text at 200 %
- **THEN** the H1 is no wider than the viewport and reads in full

#### Scenario: Source rule pins the wrapping in the layout

- **WHEN** the long-text reflow test reads `src/layouts/LegalLayout.astro`
- **THEN** the H1 class list and the `.entry-content` wrapper class list both contain `break-words`
- **AND** the test fails on the layout before this change

#### Scenario: Legal text and layout at 100 % unchanged

- **WHEN** QA compares the three legal pages before and after the change at 1280 and 375 px with text at 100 %
- **THEN** content, order and layout are the same, and `git diff` shows no change in `src/pages/aviso-legal.astro`, `src/pages/privacidad.astro` or `src/pages/cookies.astro`
