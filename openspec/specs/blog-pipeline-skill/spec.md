# blog-pipeline-skill Specification

## Purpose

The `blog-pipeline` project skill turns a real search question into a blog post draft PR in five steps (topic, outline, cover, draft, publish), using the deterministic pipeline scripts and the voice guide, and stops for the owner's approval after each step; nothing is written under `src/content/blog/` before the outline is approved and `draft` is never set to false by the skill.

## Requirements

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

### Requirement: The skill uses the pipeline scripts and the voice guide

The skill SHALL call `scripts/blog-shortlist.mjs` (with de-duplication), `scripts/blog-outline-lint.mjs`, `scripts/blog-scaffold.mjs` and `scripts/blog-word-count.mjs` for the mechanical steps, and SHALL make the draft step read and apply `docs/blog-voice.md`. Its scaffold command, run exactly as written in `SKILL.md`, SHALL produce frontmatter with `draft: true`.

#### Scenario: Scaffold as the skill calls it

- **WHEN** the test runs the command of the skill's marked scaffold block with sample values, an approved outline and `--root` set to a temporary directory
- **THEN** the written post's frontmatter contains `draft: true`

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

### Requirement: The skill states what --cover expects

The cover step of `.claude/skills/blog-pipeline/SKILL.md` SHALL say that the `- Portada:` value is the bare file name of the image saved in `src/assets/blog/`, and the draft step SHALL say, next to the marked scaffold block, that `--cover` takes exactly that file name without a path, with a real example (`--cover "diferencia-entre-seo-y-sem.jpg"` for `src/assets/blog/diferencia-entre-seo-y-sem.jpg`).

#### Scenario: Draft step explains --cover

- **WHEN** the skill test reads the text of step 4 of `SKILL.md`
- **THEN** it finds that `--cover` takes only the file name, the folder `src/assets/blog/` and the example `diferencia-entre-seo-y-sem.jpg`

#### Scenario: Marked scaffold block still runs

- **WHEN** the skill test runs the marked scaffold block with its sample values and an approved outline
- **THEN** the post is written with `draft: true`, as before

### Requirement: The draft step checks the body images

Step 4 (draft) of `.claude/skills/blog-pipeline/SKILL.md` SHALL run `node scripts/check-seo-26.mjs src/content/blog/<slug>.md` after writing the body and before the build, and SHALL fix any failure before marking the draft as approved automatically.

#### Scenario: Skill runs the check in the draft step

- **WHEN** the skill test reads the text between `## Step 4` and `## Step 5` of `SKILL.md`
- **THEN** it finds `scripts/check-seo-26.mjs`

### Requirement: The topic step documents the accepted exports

Step 1 of `.claude/skills/blog-pipeline/SKILL.md` SHALL say that `scripts/blog-shortlist.mjs` takes the saved exports in `.claude/state/seo/raw/<date>-<KEY>/` and `.claude/state/seo/ideas/<date>/` as they are, that informational keywords without question form are candidates, and that grouped variants and the "Fuera por intención" list are shown to the owner. `seo/contenido/README.md` SHALL list the accepted input shapes under "Entradas aceptadas".

#### Scenario: Skill and README name the inputs

- **WHEN** the skill test reads step 1 of `SKILL.md` and `seo/contenido/README.md`
- **THEN** step 1 names `.claude/state/seo/raw/` and "variantes", and the README has an "Entradas aceptadas" section naming Keyword Ideas, Related Keywords and People Also Ask

### Requirement: The draft step opens the local preview

Step 4 (draft) of `.claude/skills/blog-pipeline/SKILL.md` SHALL tell the owner to run `pnpm dev:borradores` and open `/blog/<slug>/` on the local dev server to see the draft as it will be published, and SHALL state that the preview does not exist in production. `package.json` SHALL define `dev:borradores` as `BLOG_DRAFT_PREVIEW=1 astro dev`.

#### Scenario: Skill names the preview

- **WHEN** the skill test reads the text between `## Step 4` and `## Step 5` of `SKILL.md`
- **THEN** it finds `pnpm dev:borradores` and `/blog/<slug>/`

#### Scenario: Script defined

- **WHEN** the test reads `package.json`
- **THEN** `scripts["dev:borradores"]` is `BLOG_DRAFT_PREVIEW=1 astro dev`

### Requirement: Step 0 explains the reference blogs

Step 0 of `.claude/skills/blog-pipeline/SKILL.md` and `seo/contenido/README.md` SHALL say that `seo/contenido/referencias.json` lists the reference blogs, how the owner adds one, that only the topic is taken (title and URL, never their text), and that a seed becomes a proposal only once its volume is measured. The weekly refresh of `.claude/harness/seo.md` SHALL say how the seed file is saved within the fetch budget and passed with `--seeds`.

#### Scenario: Docs name the list

- **WHEN** the skill test reads step 0 of `SKILL.md`, `seo/contenido/README.md` and `.claude/harness/seo.md`
- **THEN** all three name `seo/contenido/referencias.json`, and the SEO brief names `--seeds`

### Requirement: The skill has a revise mode with the same single approval

`.claude/skills/blog-pipeline/SKILL.md` SHALL have a section `## Revise mode (published post)` after step 5 that runs steps 1 to 5 on the slug of an existing published post with one owner approval, "Aprobación única (post terminado)", at the end, and whose `tema.md` and `esquema.md` carry `- Modo: revisión`.

#### Scenario: Section present with its stops

- **WHEN** the skill test reads the text after `## Revise mode (published post)`
- **THEN** it finds "Aprobación única (post terminado)" once as the only stop, and "Modo: revisión"

### Requirement: Revise mode keeps the URL and the publication date

The revise section SHALL say that the slug, the file name and the URL never change, that `pubDate` is kept and `updatedDate` becomes the revision date, that the post never goes back to draft, and that step 0 and the shortlist are skipped because the post already owns its keyword (ADR 0012).

#### Scenario: Rules stated

- **WHEN** the skill test reads the revise section
- **THEN** it finds "pubDate", "updatedDate" and "ADR 0012" and no instruction that writes `draft: false` or `draft: true`

### Requirement: Revise mode writes the post only through the revise script

In revise mode, step 4 SHALL run the marked block `<!-- blog-pipeline:revise -->` (`node scripts/blog-revise.mjs ... --write`) and then rewrite the body of that same post. "Before you start" SHALL allow writes under `src/content/blog/` only through `scripts/blog-scaffold.mjs` or, in revise mode, through `scripts/blog-revise.mjs`. The marked scaffold block SHALL stay byte-identical.

#### Scenario: Revise block as the skill calls it

- **WHEN** the skill test runs the command of the marked revise block with sample values, `--root` set to a temporary directory holding a published post (`pubDate: 2026-07-07`, no `draft`) and an approved outline with the same slug
- **THEN** it exits 0, the post keeps its path, `pubDate` and body, has `updatedDate` equal to the sample date, and has no `draft` line

### Requirement: Revise mode runs the step 4 checks plus the baseline and llms.txt

The revise section SHALL require the five checks of step 4 (`scripts/blog-word-count.mjs`, `scripts/check-seo-26.mjs`, `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`), the baseline regeneration `pnpm build && node scripts/check-seo-18.mjs --write` in the post commit, and the post's line in `public/llms.txt` when the title or description changes.

#### Scenario: Checks named

- **WHEN** the skill test reads the revise section
- **THEN** it names the five step 4 checks, `check-seo-18.mjs --write` and `public/llms.txt`

### Requirement: Revise mode ends with the owner's label and merge

Step 5 of revise mode SHALL state that `verify` fails until the owner applies `publish-approved`, that only the owner applies it and that the skill never adds it, and SHALL ask for the approval with the same notice as a new post. `seo/contenido/README.md` SHALL document the `- Modo: revisión` field.

#### Scenario: Label and field named

- **WHEN** the skill test reads the revise section and `seo/contenido/README.md`
- **THEN** the section names `publish-approved` with the owner-only statement, names `scripts/blog-approval-notice.mjs` and has no instruction to add the label, and the README names `Modo: revisión`

### Requirement: A topic needs an approved origin

`tema.md` SHALL have the line `- Origen:` with `calendario <date>`, `idea <id>` or `historia NRD-<n>`. A topic SHALL be approved automatically only when its origin is an entry with that slug in a calendar `aprobado`, an idea `aprobada`, `en curso` or `publicada`, or, in revise mode only, the story that asks for the revision. With any other origin the skill MUST NOT write the post and SHALL ask the owner. A topic with `- Descartado:` follows "The origin check covers discarded posts".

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

### Requirement: An approved calendar row is a valid topic input

Step 1 of `.claude/skills/blog-pipeline/SKILL.md` SHALL accept, besides an `aprobada` idea, an entry of `seo/contenido/calendario.md` with a topic when the calendar's `- Estado:` is `aprobado`. With such an entry the skill SHALL NOT change `seo/contenido/ideas.json`, SHALL set the entry's `Slug` in the commit that writes `tema.md`, and SHALL NOT wait for the owner there (ADR 0024).

#### Scenario: The skill names the calendar row

- **WHEN** the skill test reads steps 0 and 1 of `SKILL.md`
- **THEN** step 1 names `seo/contenido/calendario.md`, the condition that its status is `aprobado` and that the queue is not touched, and step 0 names the calendar as the exception to its stop

#### Scenario: Step 0 does not stop for a calendar entry

- **WHEN** the input is such an entry and no idea is `aprobada`
- **THEN** step 0 does not stop the pipeline

#### Scenario: No stop for a valid origin (NRD-755)

- **WHEN** the topic comes from such an entry and its origin is valid
- **THEN** step 1 records `aprobado automáticamente (<date>)` in `tema.md` and goes on to step 2

#### Scenario: A measurement that is not repeated is said

- **WHEN** the topic comes from the calendar and there is no approved spend to measure again
- **THEN** step 1 says that `tema.md` carries the last saved volume with its source and date and states that it has not been measured again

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
