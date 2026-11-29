## ADDED Requirements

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
