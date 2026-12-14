## MODIFIED Requirements

### Requirement: Near-duplicate intents are grouped

`groupNearDuplicates` in `scripts/lib/topic-dedup.mjs` SHALL group kept candidates whose intent core (the question's `topicTokens` minus `FRAME_WORDS` such as «que», «es», «diferencia», «entre») is the same set of at least two tokens. The primary SHALL be the member with the highest volume (unknown last, ties keep the earlier one); the others SHALL be its `variants`. `--limit` SHALL count groups.

#### Scenario: Owner's example

- **WHEN** the shortlist holds «diferencia entre seo y sem» (volume 590) and «que es el seo y el sem» (volume 90)
- **THEN** one candidate is printed, «diferencia entre seo y sem» as primary, with «que es el seo y el sem» as its variant, and the markdown lists the pair under "Variantes agrupadas"

#### Scenario: Single-token cores stay apart

- **WHEN** the shortlist holds «que es el seo» and «que es el sem»
- **THEN** they stay two candidates

#### Scenario: Different intents stay apart

- **WHEN** the shortlist holds «como hacer seo local» and «que es el seo local»
- **THEN** they stay two candidates

#### Scenario: Exclusions still apply first

- **WHEN** one member of a would-be group is covered by an owned intent, a published post, a draft post or a settled idea
- **THEN** it is dropped with its reason as before and does not appear as a variant

## ADDED Requirements

### Requirement: Queued proposals covered by a post leave the pending proposals

On every run, `scripts/blog-ideas-refresh.mjs` SHALL set aside from the proposals each queued `propuesta` idea whose question or keyword is covered by the title of a post in the posts folder (a clearly published post first, else a draft), and list it under «Ideas de la cola que salen de pendientes» with its `describeReason` text. The decision SHALL NOT be stored, and ideas with any other status SHALL keep their state and SHALL NOT be listed.

#### Scenario: Queued proposal covered by a draft

- **WHEN** the queue holds a `propuesta` idea added before a draft existed, and the posts folder now holds a draft (`draft: true`) whose title covers it
- **THEN** the idea is not among the proposals, the report lists it under «Ideas de la cola que salen de pendientes» with «Ya tiene un borrador en » followed by the draft's repository-relative path, and the queue file still holds it as `propuesta`

#### Scenario: Uncovered proposal stays pending

- **WHEN** a `propuesta` idea is covered by no draft and no published post
- **THEN** it stays among the proposals and is not listed in that section

#### Scenario: Settled or approved ideas keep their state

- **WHEN** ideas with status `aprobada`, `rechazada`, `en curso` and `publicada` are each covered by a draft
- **THEN** each keeps its status in the queue file and none is listed in «Ideas de la cola que salen de pendientes»

#### Scenario: The idea returns when the draft is gone

- **WHEN** a refresh set an idea aside because of a draft and the next refresh runs after that draft file was removed
- **THEN** the idea is among the proposals again and is not listed in that section

#### Scenario: The draft was published

- **WHEN** the post that covered a `propuesta` idea is now clearly published (no `draft` key)
- **THEN** the idea is listed in that section with «Ya respondida por el post publicado /blog/<slug>/» and is not among the proposals

#### Scenario: Fewer than four proposals left

- **WHEN** after setting covered ideas aside fewer than four proposals remain
- **THEN** the report states how many proposals remain and how many queued ideas leave the pending proposals because a draft or a published post already covers them

#### Scenario: No covered idea leaves the report as before

- **WHEN** no `propuesta` idea is covered by a post
- **THEN** the report has no «Ideas de la cola que salen de pendientes» section and its proposals equal those of the run before this change
