## ADDED Requirements

### Requirement: A discarded post is recorded in its topic

When the owner discards a post, its `tema.md` SHALL get the line `- Descartado: <YYYY-MM-DD>`, with `- Origen:` and `- Estado:` unchanged. For a topic of the calendar it carries the date of its `- Origen:`; for any other topic, the day the owner discards it. The discarded post stays `draft: true` or is never written. A discarded revision does not carry the line, because its post is still published. `SKILL.md` SHALL say the same.

#### Scenario: Skill and specification record it the same way

- **WHEN** the skill test reads the section "If the owner discards a post" of `.claude/skills/blog-pipeline/SKILL.md` and this requirement
- **THEN** both have the line, the date it carries, the state of the post and the exception for revisions

### Requirement: The calendar date of a discarded post is given up

In the same PR, the next post that already has its approvals takes that calendar date, or the date reads «sin tema», and the other dates do not move. The post that takes the date, if it comes from the calendar, changes the date of its own `- Origen:` to the new one. `SKILL.md` SHALL say the same.

#### Scenario: Skill and specification give up the date the same way

- **WHEN** the skill test reads the section "If the owner discards a post" of `SKILL.md` and this requirement
- **THEN** both say what happens to the calendar date and that the post that takes it changes the date of its origin

### Requirement: The origin check covers discarded posts

A topic with the line `- Descartado:` MUST fail the check when its post exists and is not a draft, whatever its `- Estado:` and its origin. For a topic of the calendar, the origin check SHALL also require that the line carries the date of its `- Origen:`, that the approved calendar has an entry of that date, and that the entry is «sin tema» or has the slug of another post.

#### Scenario: Discarded date not in the calendar

- **WHEN** a topic of the calendar says it was discarded on a date with no entry in the approved calendar
- **THEN** the origin check returns a problem that names the date

#### Scenario: Slot left without a topic or taken by another post

- **WHEN** a topic of the calendar says it was discarded on the date of its origin, that date is «sin tema» or has another post, and its own post is a draft or does not exist
- **THEN** the origin check returns no problem

#### Scenario: Discarded post that is not a draft

- **WHEN** a topic has the line, with any state and any origin, and its post is not a draft
- **THEN** the check returns a problem that names the post, and the project tests that `verify` runs fail

#### Scenario: Discarded post still in its slot

- **WHEN** a topic of the calendar says it was discarded on a date whose entry still has its slug
- **THEN** the origin check returns a problem that names the date

#### Scenario: Discarded ChatGPT post

- **WHEN** the topic of the ChatGPT post is checked against sample calendars where its date is «sin tema» or has another post, with a sample post that is a draft
- **THEN** it passes with the line and fails without it, whatever the state of the real post

## MODIFIED Requirements

### Requirement: A topic needs an approved origin

`tema.md` SHALL have the line `- Origen:` with one of three values: `calendario <date>`, `idea <id>` or `historia NRD-<n>`. A topic SHALL be approved automatically only when the origin is an entry with that slug in a calendar whose status is `aprobado`, an idea whose status is `aprobada`, `en curso` or `publicada`, or, in revise mode only, the tracker story that asks for the revision. With any other origin the skill MUST NOT write the post and SHALL ask the owner. A topic with the line `- Descartado:` follows "The origin check covers discarded posts"; without it, the state of the post does not count.

#### Scenario: Topic of the calendar or the queue

- **WHEN** the origin is an entry of the approved calendar with the same slug, or an idea the owner approved
- **THEN** the origin check returns no problem

#### Scenario: Topic from somewhere else

- **WHEN** a new post has no origin, an idea still `propuesta` or `rechazada`, a date that is not in the calendar, or a story as its origin
- **THEN** the origin check returns a problem that names it, and the skill says to ask the owner and write nothing

#### Scenario: Revision with its story

- **WHEN** `tema.md` has `- Modo: revisión` and `- Origen: historia NRD-404`
- **THEN** the origin check returns no problem

#### Scenario: Topic that was not discarded

- **WHEN** a topic without the line `- Descartado:` is checked with its post as a draft, published or missing
- **THEN** the three results are the same, and equal to the result before this rule
