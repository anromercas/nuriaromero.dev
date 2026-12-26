## MODIFIED Requirements

### Requirement: Each entry says what is needed to decide and approve

Each entry with a topic SHALL state the topic, the main search, its monthly volume with source and measurement date, an existing service page, the current pipeline step and the last day of its pending approval. For a post dated D there MUST be one approval, "Aprobación única (post terminado)", due at D-5.

#### Scenario: The two posts keep their approvals

- **WHEN** the entries of 2027-01-19 and 2027-04-06 are read
- **THEN** they keep the last days they had, D-14 (topic), D-11 (outline), D-8 (cover), D-5 (draft) and D-1 (publication), for each approval still pending

#### Scenario: Complete entry

- **WHEN** the entry of 2027-01-19 has its five approvals pending
- **THEN** their last days are 2027-01-05, 2027-01-08, 2027-01-11, 2027-01-14 and 2027-01-18

#### Scenario: Incomplete entry

- **WHEN** an entry lacks a field, names a page that is not a service page, or has a deadline that does not match its date
- **THEN** the calendar check reports the date of the entry and the field

#### Scenario: One approval per entry

- **WHEN** the entries of 2027-02-02, 2027-02-16, 2027-03-02 and 2027-03-16 are read
- **THEN** each has only the single approval, with last days 2027-01-28, 2027-02-11, 2027-02-25 and 2027-03-11, and the check reports an entry of those dates that lists numbered approvals or lacks the single one

#### Scenario: The two posts already under way

- **WHEN** the entries of 2027-01-19 and 2027-04-06 are read
- **THEN** only approval 5 is pending in each, with last days 2027-01-18 and 2027-04-05, and the topic, outline and cover of 2027-01-19 stay approved by the owner in their files

### Requirement: Merge a day ahead, or the distribution waits

Each entry with a topic SHALL say that the post is merged at the latest at 10:00 of the day before its date, and that its distribution waits when the post cannot be seen on the public site at 10:00 of its date. The calendar SHALL say that a post approved after the last day of its approval keeps its date when it is merged in time.

#### Scenario: Merge deadline

- **WHEN** the entry of 2027-02-02 is read
- **THEN** it says to merge at the latest on 2027-02-01 at 10:00 and that the distribution waits if the post cannot be seen at 10:00 of its date

#### Scenario: Late approval

- **WHEN** the rules for a post that misses its date are read
- **THEN** they say that approving after the last day does not lose the date if the merge is in time
