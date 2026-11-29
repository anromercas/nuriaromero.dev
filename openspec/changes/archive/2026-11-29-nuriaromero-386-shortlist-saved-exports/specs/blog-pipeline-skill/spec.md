## ADDED Requirements

### Requirement: The topic step documents the accepted exports

Step 1 of `.claude/skills/blog-pipeline/SKILL.md` SHALL say that `scripts/blog-shortlist.mjs` takes the saved exports in `.claude/state/seo/raw/<date>-<KEY>/` and `.claude/state/seo/ideas/<date>/` as they are, that informational keywords without question form are candidates, and that grouped variants and the "Fuera por intención" list are shown to the owner. `seo/contenido/README.md` SHALL list the accepted input shapes under "Entradas aceptadas".

#### Scenario: Skill and README name the inputs

- **WHEN** the skill test reads step 1 of `SKILL.md` and `seo/contenido/README.md`
- **THEN** step 1 names `.claude/state/seo/raw/` and "variantes", and the README has an "Entradas aceptadas" section naming Keyword Ideas, Related Keywords and People Also Ask
