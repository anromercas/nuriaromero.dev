## MODIFIED Requirements

### Requirement: Non-parked public pages fit the viewport with text at 200 %

With this change, NRD-478, NRD-484, NRD-485 and NRD-542 merged, every public page that is not parked, and the 404 page, SHALL have a total width no larger than the viewport at 320, 375 and 768 px with text at 200 %, whether the text is doubled through the page (`html { font-size: 200% }`) or through the browser's default font size set to 32 px, and at 100 % text every page SHALL keep its content, order and layout.

#### Scenario: Whole-page sweep

- **WHEN** QA runs the reflow sweep on the build at the PR head with its default widths
- **THEN** every swept page except the parked ones (the four `web-para-*-sevilla` and `/seo-para-clinicas-capilares-sevilla/`) reports a page width no larger than the viewport at 320, 375 and 768 px

#### Scenario: Layout unchanged at 100 % text

- **WHEN** QA compares each page before and after the change at 1280, 768 and 375 px with text at 100 %
- **THEN** content, order and layout are the same

#### Scenario: The 404 page fits at 768 px

- **WHEN** QA runs the reflow sweep with `--widths 768 --only /404.html` on the build at the PR head
- **THEN** the `/404.html` row reports a page width no larger than 768 and the sweep exits 0

#### Scenario: Browser font size doubled at 768 px

- **WHEN** QA runs the reflow sweep with `--widths 768 --font browser` on the build at the PR head
- **THEN** every swept page except the parked ones, and `/404.html`, reports a page width no larger than 768 with Chrome's default font size at 32 px and the `html` font size untouched
