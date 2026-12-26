## ADDED Requirements

### Requirement: An approved calendar row is a valid topic input

Step 1 of `.claude/skills/blog-pipeline/SKILL.md` SHALL accept, besides an `aprobada` idea, an entry of `seo/contenido/calendario.md` with a topic when the calendar's `- Estado:` is `aprobado`. With such an entry the skill SHALL NOT add or change any idea of `seo/contenido/ideas.json`, SHALL set the entry's `Slug` in the commit that writes `tema.md`, and, since NRD-755 (ADR 0024), SHALL NOT stop there: it records `aprobado automáticamente (<date>)` when the origin is valid. Step 0 SHALL NOT stop the pipeline for lack of an `aprobada` idea when the input is such an entry.

#### Scenario: The skill names the calendar row

- **WHEN** the skill test reads steps 0 and 1 of `SKILL.md`
- **THEN** step 1 names `seo/contenido/calendario.md`, the condition that its status is `aprobado` and that the queue is not touched, and step 0 names the calendar as the exception to its stop

#### Scenario: A measurement that is not repeated is said

- **WHEN** the topic comes from the calendar and there is no approved spend to measure again
- **THEN** step 1 says that `tema.md` carries the last saved volume with its source and date and states that it has not been measured again
