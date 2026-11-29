# blog-pipeline-skill Specification

## Purpose

The `blog-pipeline` project skill turns a real search question into a blog post draft PR in five steps (topic, outline, cover, draft, publish), using the deterministic pipeline scripts and the voice guide, and stops for the owner's approval after each step; nothing is written under `src/content/blog/` before the outline is approved and `draft` is never set to false by the skill.

## Requirements

### Requirement: The skill runs five steps with an owner approval after each

`.claude/skills/blog-pipeline/SKILL.md` SHALL define, in order, the steps topic, outline, cover, draft and publish, each ending at a named approval point "Aprobación 1 (tema)", "Aprobación 2 (esquema)", "Aprobación 3 (portada)", "Aprobación 4 (borrador)" and "Aprobación 5 (publicación)", where the skill stops and waits for the owner.

#### Scenario: Approval points named

- **WHEN** the skill test reads `SKILL.md`
- **THEN** it finds the five approval point names in that order

### Requirement: Topic and outline are written to the content folder and stop for approval

The topic step SHALL write `seo/contenido/<slug>/tema.md` and the outline step `seo/contenido/<slug>/esquema.md` from the skill templates, each with `Estado: pendiente de aprobación`, and stop. The outline SHALL pass `scripts/blog-outline-lint.mjs` before the skill asks for approval.

#### Scenario: Sample run stops after the outline

- **WHEN** the skill runs on a sample topic and the owner approves the topic
- **THEN** `seo/contenido/<slug>/tema.md` and `seo/contenido/<slug>/esquema.md` exist, the outline passes the lint, the skill stops at "Aprobación 2 (esquema)" and nothing exists under `src/content/blog/` for that slug

### Requirement: No post file is written before the outline is approved

`scripts/blog-scaffold.mjs --write` SHALL require `--outline <esquema.md>` (resolved under `--root`) that passes the outline lint, whose `Estado` is `aprobado` (optionally followed by a date) and whose `Slug` equals `--slug`; otherwise it SHALL exit non-zero without creating any file.

#### Scenario: Pending outline

- **WHEN** the scaffold runs with `--write` and an outline whose `Estado` is `pendiente de aprobación`
- **THEN** it exits 1 and `src/content/blog/<slug>.md` does not exist

#### Scenario: Approved outline

- **WHEN** the scaffold runs with `--write` and an approved, lint-clean outline with the same slug
- **THEN** it writes `src/content/blog/<slug>.md` whose frontmatter has `draft: true`

### Requirement: The skill uses the pipeline scripts and the voice guide

The skill SHALL call `scripts/blog-shortlist.mjs` (with de-duplication), `scripts/blog-outline-lint.mjs`, `scripts/blog-scaffold.mjs` and `scripts/blog-word-count.mjs` for the mechanical steps, and SHALL make the draft step read and apply `docs/blog-voice.md`. Its scaffold command, run exactly as written in `SKILL.md`, SHALL produce frontmatter with `draft: true`.

#### Scenario: Scaffold as the skill calls it

- **WHEN** the test runs the command of the skill's marked scaffold block with sample values, an approved outline and `--root` set to a temporary directory
- **THEN** the written post's frontmatter contains `draft: true`

### Requirement: The draft always carries the cover and its alt

The cover step SHALL place the approved image under `src/assets/blog/<slug>.<ext>` with alt text approved by the owner, and the draft step SHALL always scaffold the post with that `cover` (the scaffold rejects a post without one).

#### Scenario: Draft without cover

- **WHEN** the draft step is attempted before a cover is approved
- **THEN** the skill stops at "Aprobación 3 (portada)" and no post is scaffolded

### Requirement: Publishing is the owner's decision

The publish step SHALL hand the draft branch to the team-harness PR flow (PR into `develop`, CI `verify`) and SHALL NOT change `draft` to `false`; the owner flips it when approving and merging. `SKILL.md` SHALL NOT contain an instruction to set `draft: false`. The publish step SHALL state that `verify` fails on a PR that publishes a post until it carries the GitHub label `publish-approved`, that only the owner applies that label, and that the skill never adds it.

#### Scenario: No draft flip

- **WHEN** the skill test scans `SKILL.md`
- **THEN** it finds no instruction that writes `draft: false` and finds the statement that only the owner flips `draft`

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

Step 4 (draft) of `.claude/skills/blog-pipeline/SKILL.md` SHALL run `node scripts/check-seo-26.mjs src/content/blog/<slug>.md` after writing the body and before the build, and SHALL fix any failure before asking for "Aprobación 4 (borrador)".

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

### Requirement: The skill has a revise mode with the same stops

`.claude/skills/blog-pipeline/SKILL.md` SHALL have a section `## Revise mode (published post)` after step 5 that runs steps 1 to 5 on the slug of an existing published post with the same approval points "Aprobación 1 (tema)" to "Aprobación 5 (publicación)", and whose `tema.md` and `esquema.md` carry `- Modo: revisión`.

#### Scenario: Section present with its stops

- **WHEN** the skill test reads the text after `## Revise mode (published post)`
- **THEN** it finds "Aprobación 1 (tema)", "Aprobación 2 (esquema)", "Aprobación 3 (portada)" and "Aprobación 4 (borrador)" in order, and "Modo: revisión"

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

Step 5 of revise mode SHALL state that `verify` fails until the owner applies `publish-approved`, that only the owner applies it and that the skill never adds it. `seo/contenido/README.md` SHALL document the `- Modo: revisión` field.

#### Scenario: Label and field named

- **WHEN** the skill test reads the revise section and `seo/contenido/README.md`
- **THEN** the section names `publish-approved` with the owner-only statement and no instruction to add it, and the README names `Modo: revisión`
