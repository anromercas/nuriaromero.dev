## MODIFIED Requirements

### Requirement: Every section heading has one keyword heading and one accent phrase

A section SHALL open with a sentence-case keyword heading (the real `h2`, or the `h1` in the hero) followed by a display title paragraph in which at most one phrase, given by the page, is set as the serif accent. A page whose copy gives one heading per section MAY pass only the title: the title is then the real `h2` or `h1`, set in the display style with the same accent rule, and no second paragraph repeats it.

#### Scenario: Accent phrase present in the title

- **WHEN** a page passes a title and an accent phrase contained in it
- **THEN** the display title renders the accent phrase once inside an `em` and the rest as plain text

#### Scenario: Accent phrase absent from the title

- **WHEN** the accent phrase is not part of the title or no accent is given
- **THEN** the display title renders the whole title as plain text with no `em`

#### Scenario: Title without a keyword heading

- **WHEN** a page passes a title and no keyword heading
- **THEN** the section renders one heading element with the title in the display style and its accent, and no separate display paragraph
