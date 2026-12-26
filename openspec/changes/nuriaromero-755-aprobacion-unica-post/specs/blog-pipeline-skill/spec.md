## RENAMED Requirements

- FROM: `### Requirement: The skill runs five steps with an owner approval after each`
- TO: `### Requirement: The skill runs five steps with one owner approval at the end`
- FROM: `### Requirement: The skill has a revise mode with the same stops`
- TO: `### Requirement: The skill has a revise mode with the same single approval`

## MODIFIED Requirements

### Requirement: The skill runs five steps with one owner approval at the end

`.claude/skills/blog-pipeline/SKILL.md` SHALL define, in order, the steps topic, outline, cover, draft and publish, and SHALL have one owner approval point, "Aprobación única (post terminado)", in the publish step. The topic, outline, cover and draft steps SHALL NOT wait for the owner. When one of them ends, the skill SHALL record in its file `aprobado automáticamente (<YYYY-MM-DD>)` (`aprobada automáticamente` for the cover) and MUST NOT write that the owner approved it.

#### Scenario: Approval points named

- **WHEN** the skill test reads `SKILL.md`
- **THEN** it finds "Aprobación única (post terminado)" in step 5, and no "Stop:" line in steps 1 to 4

#### Scenario: A step that ends without a stop

- **WHEN** the topic, outline, cover or draft step ends
- **THEN** the skill says which line records the automatic approval and its date: `- Estado:` of `tema.md`, and `- Estado:`, `- Portada:` and `- Borrador:` of `esquema.md`

### Requirement: No post file is written before the outline is approved

`scripts/blog-scaffold.mjs --write` SHALL require `--outline <esquema.md>` (resolved under `--root`) that passes the outline lint, whose `Estado` is `aprobado` (optionally followed by a date) or `aprobado automáticamente (<YYYY-MM-DD>)` and whose `Slug` equals `--slug`; otherwise it SHALL exit non-zero without creating any file. `scripts/blog-revise.mjs` SHALL accept the same two states.

#### Scenario: Pending outline

- **WHEN** the scaffold runs with `--write` and an outline whose `Estado` is `pendiente de aprobación`
- **THEN** it exits 1 and `src/content/blog/<slug>.md` does not exist

#### Scenario: Approved outline

- **WHEN** the scaffold runs with `--write` and an approved, lint-clean outline with the same slug
- **THEN** it writes `src/content/blog/<slug>.md` whose frontmatter has `draft: true`

#### Scenario: Outline approved automatically

- **WHEN** the scaffold runs with `--write` and a lint-clean outline whose `Estado` is `aprobado automáticamente (2027-01-20)`
- **THEN** it writes the post, and with `aprobado automáticamente` without a date it exits 1 and writes nothing

### Requirement: The draft always carries the cover and its alt

The cover step SHALL place the image under `src/assets/blog/<slug>.<ext>` with alt text, following the current rules on licence, recognisable people and credits, and the draft step SHALL always scaffold the post with that `cover` (the scaffold rejects a post without one).

#### Scenario: Draft without cover

- **WHEN** the draft step is attempted while `esquema.md` has no approved `- Portada:` line
- **THEN** the skill goes back to the cover step and no post is scaffolded

### Requirement: Publishing is the owner's decision

The publish step SHALL use a publication PR into `develop`, separate from the PR that brought the draft. In it the skill SHALL remove the `draft: true` line, set the publication date and make the changes on other pages, before it asks for the approval. `SKILL.md` SHALL NOT contain an instruction to set `draft: false`, and no other step touches the draft line.

#### Scenario: No draft flip

- **WHEN** the skill test scans `SKILL.md`
- **THEN** it finds no instruction that writes `draft: false`, and that only step 5 removes the `draft: true` line, in the publication PR and before the notice

#### Scenario: The label is the owner's

- **WHEN** the skill test reads step 5 of `SKILL.md`
- **THEN** it says that `verify` fails on a PR that publishes a post until it carries `publish-approved`, that only the owner applies that label and that the skill never adds it

#### Scenario: Publish label named

- **WHEN** the skill test scans `SKILL.md`
- **THEN** it finds `publish-approved` in step 5 with the statement that only the owner applies it, and finds no instruction to add the label

### Requirement: The draft step checks the body images

Step 4 (draft) of `.claude/skills/blog-pipeline/SKILL.md` SHALL run `node scripts/check-seo-26.mjs src/content/blog/<slug>.md` after writing the body and before the build, and SHALL fix any failure before marking the draft as approved automatically.

#### Scenario: Skill runs the check in the draft step

- **WHEN** the skill test reads the text between `## Step 4` and `## Step 5` of `SKILL.md`
- **THEN** it finds `scripts/check-seo-26.mjs`

### Requirement: The skill has a revise mode with the same single approval

`.claude/skills/blog-pipeline/SKILL.md` SHALL have a section `## Revise mode (published post)` after step 5 that runs steps 1 to 5 on the slug of an existing published post with one owner approval, "Aprobación única (post terminado)", at the end, and whose `tema.md` and `esquema.md` carry `- Modo: revisión`.

#### Scenario: Section present with its stops

- **WHEN** the skill test reads the text after `## Revise mode (published post)`
- **THEN** it finds "Aprobación única (post terminado)" once as the only stop, and "Modo: revisión"

### Requirement: Revise mode ends with the owner's label and merge

Step 5 of revise mode SHALL state that `verify` fails until the owner applies `publish-approved`, that only the owner applies it and that the skill never adds it, and SHALL ask for the approval with the same notice as a new post. `seo/contenido/README.md` SHALL document the `- Modo: revisión` field.

#### Scenario: Label and field named

- **WHEN** the skill test reads the revise section and `seo/contenido/README.md`
- **THEN** the section names `publish-approved` with the owner-only statement, names `scripts/blog-approval-notice.mjs` and has no instruction to add the label, and the README names `Modo: revisión`

## ADDED Requirements

### Requirement: A topic needs an approved origin

`tema.md` SHALL have the line `- Origen:` with one of three values: `calendario <date>`, `idea <id>` or `historia NRD-<n>`. A topic SHALL be approved automatically only when the origin is an entry with that slug in a calendar whose status is `aprobado`, an idea whose status is `aprobada`, `en curso` or `publicada`, or, in revise mode only, the tracker story that asks for the revision. With any other origin the skill MUST NOT write the post and SHALL ask the owner.

#### Scenario: Topic of the calendar or the queue

- **WHEN** the origin is an entry of the approved calendar with the same slug, or an idea the owner approved
- **THEN** the origin check returns no problem

#### Scenario: Topic from somewhere else

- **WHEN** a new post has no origin, an idea still `propuesta` or `rechazada`, a date that is not in the calendar, or a story as its origin
- **THEN** the origin check returns a problem that names it, and the skill says to ask the owner and write nothing

#### Scenario: Revision with its story

- **WHEN** `tema.md` has `- Modo: revisión` and `- Origen: historia NRD-404`
- **THEN** the origin check returns no problem

### Requirement: Weak demand is told to the owner before writing

The topic step SHALL run `scripts/blog-topic-demand.mjs` on the last saved measurement, with no new spend. When the demand does not hold, the skill SHALL comment the figures and their date on the post's story before the draft step, SHALL record the notice in `tema.md` as `- Aviso de demanda:`, and SHALL continue without waiting. If the owner discards the topic, the skill MUST NOT write the post.

#### Scenario: Notice without a wait

- **WHEN** the skill test reads step 1 of `SKILL.md`
- **THEN** it finds the script, the comment before the draft step, that the notice is not an approval, and that a topic the owner discards is not written

### Requirement: The team merges only after the approval and near the date

The skill SHALL label the post's story `needs-human` when it posts the notice. The team SHALL remove that label only when the PR carries `publish-approved`, `verify` is green and it is at most 2 days before the publication date, or at once for a revision. `CLAUDE.md` SHALL state this rule, so that unattended runs apply it.

#### Scenario: Rule in both places

- **WHEN** the skill test reads step 5 of `SKILL.md` and `CLAUDE.md`
- **THEN** both name `needs-human`, `publish-approved` and the 2 days, and say that a revision does not wait for a date

### Requirement: The single approval is provisional

An ADR SHALL declare the single approval provisional, link TH-226 and NRD-621, and list the files and rules it changes, so that NRD-621 can remove them.

#### Scenario: ADR complete

- **WHEN** the skill test reads `docs/adr/0024-single-owner-approval-per-post.md`
- **THEN** it finds "provisional", links to TH-226 and NRD-621, and every new script of this change, and each listed file exists

### Requirement: Topic and outline are written to the content folder and record their approval

The topic step SHALL write `seo/contenido/<slug>/tema.md` and the outline step `seo/contenido/<slug>/esquema.md` from the skill templates, each with `Estado: pendiente` until its condition is met. The topic SHALL be marked as approved automatically only when its origin is valid, and the outline only when it passes `scripts/blog-outline-lint.mjs`.

#### Scenario: Sample run goes from topic to draft

- **WHEN** the skill runs on a topic of the approved calendar
- **THEN** it writes `tema.md`, `esquema.md`, the cover and the post with `draft: true` without waiting for the owner, and each file carries its automatic approval and its date

## REMOVED Requirements

### Requirement: Topic and outline are written to the content folder and stop for approval

**Reason**: topic and outline no longer wait for the owner (NRD-755).

**Migration**: replaced by "Topic and outline are written to the content folder and record their approval".
