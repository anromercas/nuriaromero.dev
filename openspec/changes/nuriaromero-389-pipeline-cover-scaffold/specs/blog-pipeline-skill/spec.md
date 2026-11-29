## ADDED Requirements

### Requirement: The skill states what --cover expects

The cover step of `.claude/skills/blog-pipeline/SKILL.md` SHALL say that the `- Portada:` value is the bare file name of the image saved in `src/assets/blog/`, and the draft step SHALL say, next to the marked scaffold block, that `--cover` takes exactly that file name without a path, with a real example (`--cover "diferencia-entre-seo-y-sem.jpg"` for `src/assets/blog/diferencia-entre-seo-y-sem.jpg`).

#### Scenario: Draft step explains --cover

- **WHEN** the skill test reads the text of step 4 of `SKILL.md`
- **THEN** it finds that `--cover` takes only the file name, the folder `src/assets/blog/` and the example `diferencia-entre-seo-y-sem.jpg`

#### Scenario: Marked scaffold block still runs

- **WHEN** the skill test runs the marked scaffold block with its sample values and an approved outline
- **THEN** the post is written with `draft: true`, as before
