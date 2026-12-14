## ADDED Requirements

### Requirement: The pill check judges only the site header

With `--header --pill` the sweep SHALL measure against the pill only the controls inside the site header, the `header` element that contains the pill (`header nav`). Controls of any other `header` element on the page, such as a blog post's own header, SHALL NOT be measured against the pill.

#### Scenario: A header inside the page content is not judged against the pill

- **WHEN** QA runs the sweep with `--header --pill` on a blog post whose `<article>` has its own `<header>` with an author link outside the pill
- **THEN** that link is not listed as a pill offender and does not mark the row, while a site header control that passes the pill still marks the row and is named
