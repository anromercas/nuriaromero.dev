## MODIFIED Requirements

### Requirement: The page stays within its text budget

The visible words in the page `<main>` SHALL be between 700 and 900, measured with the same method as the current figure. With the Google rating visible and the link to the WhatsApp automation post present, they MUST NOT exceed 891.

#### Scenario: Word budget

- **WHEN** the template page check measures the built page
- **THEN** the visible word count of `<main>` is at least 700 and at most 900

#### Scenario: Budget with the rating and the post link

- **WHEN** the page is built with the Google rating and measured, adding the seven words of the post link while the page does not carry it
- **THEN** the word count of `<main>` is at most 891
