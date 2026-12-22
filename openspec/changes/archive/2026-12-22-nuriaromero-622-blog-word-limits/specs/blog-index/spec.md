## MODIFIED Requirements

### Requirement: The blog index stays short

The visible words in the page `<main>`, measured with the template page check method, SHALL be at least 150 in total. The page's own text, which is that total minus the words of the post cards, SHALL be at most 130 words, and each post card (one entry of the post list: date, title and description) SHALL be at most 60 words. There SHALL be no maximum on the total, so publishing a post whose card fits never requires changing a limit. Draft posts SHALL NOT count.

#### Scenario: Word cap

- **WHEN** the page lists eight, twelve or twenty published posts, each card has at most 60 words and the own text at most 130
- **THEN** the template page check passes for `/blog/` with the same limits

#### Scenario: Own text over its maximum

- **WHEN** the own text of the page has more than 130 words
- **THEN** the template page check fails with the own words measured and the maximum, 130

#### Scenario: A post card over its maximum

- **WHEN** the card of one post has more than 60 words
- **THEN** the template page check fails naming that post's slug, its words and the maximum, 60

#### Scenario: Drafts do not count

- **WHEN** the site is built with a draft post whose card would have more than 60 words
- **THEN** the built page has no card for it and the check reports no failure for `/blog/`

#### Scenario: Limits have one source

- **WHEN** the tests and the check need a limit of `/blog/`
- **THEN** both read it from the template page registry, no other registered page declares list limits, and those pages are still checked against their own word range

#### Scenario: The visible page is unchanged

- **WHEN** `/blog/` is built before and after this change with the same posts
- **THEN** its visible text, styles and published update date are the same

#### Scenario: Total under the minimum

- **WHEN** `<main>` has fewer than 150 visible words in total
- **THEN** the template page check fails with the measured count and the minimum
