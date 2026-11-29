## ADDED Requirements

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

- **WHEN** one member of a would-be group is covered by an owned intent, a published post or a settled idea
- **THEN** it is dropped with its reason as before and does not appear as a variant
