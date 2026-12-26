# blog-calendar Specification

## Purpose
The publishing calendar of the blog says which post goes out on each date, what the owner has to approve and by when, and how each post is shared on social networks, so the blog keeps a steady pace without publishing anything she has not approved.

## Requirements

### Requirement: The calendar lives in the content folder with six dated posts

The repository SHALL track `seo/contenido/calendario.md`, written in Spanish. It MUST hold six dates, the first and third Tuesday of each month from 2027-01-19 to 2027-04-06, all at 10:00 Madrid time. `seo/contenido/README.md` SHALL name the file and say how to update it.

#### Scenario: Six dates

- **WHEN** the calendar is read
- **THEN** its entries are dated 2027-01-19, 2027-02-02, 2027-02-16, 2027-03-02, 2027-03-16 and 2027-04-06, in that order, all at 10:00

#### Scenario: README names the calendar

- **WHEN** `seo/contenido/README.md` is read
- **THEN** it names `calendario.md` and says which fields change when a post moves forward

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

### Requirement: Only topics with a measured volume enter

An entry SHALL give a volume only when it comes from a saved measurement with source and date, and MUST NOT give an estimated figure. A date without such a topic SHALL read «sin tema».

#### Scenario: Volume without a measurement

- **WHEN** an entry has a volume with no source or no measurement date
- **THEN** the calendar check reports it

#### Scenario: Date without a topic

- **WHEN** fewer than six topics have a measured volume
- **THEN** the remaining date reads «sin tema», with no search and no volume, and the check accepts it

### Requirement: No calendar search repeats an owned one

The main search of an entry MUST NOT repeat a search owned by another page, the main search of a published or draft post other than its own, or that of another entry.

#### Scenario: Repeated search

- **WHEN** an entry uses a search from `keywordOwners`, from the `tema.md` of another post, or from another entry
- **THEN** the calendar check reports both sides

#### Scenario: Own post

- **WHEN** an entry has the slug of a draft and the same main search as the `tema.md` of that slug
- **THEN** the calendar check accepts it

### Requirement: Distribution happens the day the post is live

Each new post and each revision of a post SHALL be shared the same day it appears on the public site, on networks that always include Facebook. The calendar MUST say that no piece is published before checking that the post, or its revision, can be seen on the public site.

#### Scenario: Distribution of a new post

- **WHEN** the entry of a new post is read
- **THEN** its distribution has the date of the post and its networks, Facebook among them

#### Scenario: Distribution of a revision

- **WHEN** the distribution rules are read
- **THEN** they say that a revision is shared the day it appears on the public site, on which networks, Facebook among them, and only after checking that it can be seen there

### Requirement: Published posts have a distribution status

The calendar SHALL list every post published up to 2026-12-22 as «difundido», naming a published or scheduled piece that links to it, or as «sin difundir». A post «sin difundir» MUST have an assigned week and a day that is not the date of a new post, with Facebook among its networks.

#### Scenario: All six posts listed

- **WHEN** the table of published posts is read
- **THEN** it has the six posts published up to 2026-12-22, `precio-seo-local-sevilla` among them, each with one of the two statuses

#### Scenario: Post without distribution

- **WHEN** a post is «sin difundir»
- **THEN** its row has a week, a day in that week that is not the date of a new post, and networks that include Facebook

### Requirement: The calendar is a proposal until the owner approves it

While its status is «propuesta», the calendar SHALL show as an open decision of the owner whether the piece for a new post is added on Tuesday or replaces the blog piece of Thursday, with the TikTok publications of each month under each option against the limit of 20. While it is a proposal the team MUST NOT merge it, schedule any of its pieces or publish any of its posts.

#### Scenario: Open decision

- **WHEN** the calendar status is «propuesta»
- **THEN** the decision is marked as open and the table gives 18, 18, 20 and 19 publications from January to April if the piece is added, and 17, 16, 18 and 18 if it is moved

#### Scenario: Approved calendar with an open decision

- **WHEN** the status is «aprobado» and the decision is still marked as open
- **THEN** the calendar check reports it

### Requirement: The finished draft has a date

The post `como-conseguir-mas-clientes-negocio-sevilla` SHALL have one of the six dates while it is a draft. Its entry MUST say that only the publication approval is pending and that no story publishes it yet, until that story exists.

#### Scenario: Entry of the draft

- **WHEN** the entry of 2027-04-06 is read
- **THEN** it has that slug, only the publication approval pending, with last day 2027-04-05, and says that it has no story to publish it

### Requirement: Merge a day ahead, or the distribution waits

Each entry with a topic SHALL say that the post is merged at the latest at 10:00 of the day before its date, and that its distribution waits when the post cannot be seen on the public site at 10:00 of its date. The calendar SHALL say that a post approved after the last day of its approval keeps its date when it is merged in time.

#### Scenario: Merge deadline

- **WHEN** the entry of 2027-02-02 is read
- **THEN** it says to merge at the latest on 2027-02-01 at 10:00 and that the distribution waits if the post cannot be seen at 10:00 of its date

#### Scenario: Late approval

- **WHEN** the rules for a post that misses its date are read
- **THEN** they say that approving after the last day does not lose the date if the merge is in time

### Requirement: A dropped post does not move the other dates

The calendar SHALL say that, when a post is discarded or misses its date, the next post that already has its approvals takes the slot, that without one the date reads «sin tema», and that the other dates do not move.

#### Scenario: Dropped post

- **WHEN** the owner reads what to do with a dropped post
- **THEN** she finds the three rules: the next approved post takes the slot, otherwise «sin tema», and the other dates stay
