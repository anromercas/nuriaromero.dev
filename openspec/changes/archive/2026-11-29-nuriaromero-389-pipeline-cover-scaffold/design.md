## Context

Story [NRD-389](https://nuriaromerodev.atlassian.net/browse/NRD-389).

- `scripts/blog-scaffold.mjs:14-38` parses `--name value` flags into `opts`; `--cover` goes to `buildPostFrontmatter({ cover: { file: opts.cover, alt } })` (`:42-56`) and, with `--write`, is checked at `src/assets/blog/<cover>` (`:76-77`). `--help` is not a known flag today (it fails as `unknown option --help`).
- `scripts/lib/post-frontmatter.mjs:31-33` throws `cover.file must be a basename: <file>` for any `/` or `\`; the CLI prints it as `blog-scaffold: cover.file must be a basename: ...`. `tests/blog-scaffold.test.js` "invalid inputs throw" relies on the library messages.
- `.claude/skills/blog-pipeline/SKILL.md`: step 3 says "Save it as `src/assets/blog/<slug>.<jpg|png|webp>`" and "Record `- Portada: <file> | alt: <texto>`"; step 4 has the marked block `<!-- blog-pipeline:scaffold -->` with `--cover "<cover>"`. `tests/blog-pipeline-skill.test.js:101-125` fills the block's placeholders from `SAMPLE` (keys `slug`, `title`, `description`, `date`, `cover`, `alt`, `tags`) and fails on an unknown placeholder.
- Real cover of NRD-383: `src/assets/blog/diferencia-entre-seo-y-sem.jpg`.

## Goals / Non-Goals

**Goals:** a path in `--cover` fails with a Spanish message that says what to pass; `--help` documents it; the skill says it with a real example.

**Non-Goals:** normalising paths; changing the library or its messages; changing the block's placeholders.

## Decisions

**Approach.** Fail, do not normalise: a path such as `social/mediateca/x.jpg` normalised to `x.jpg` would silently scaffold a post pointing at whatever `src/assets/blog/x.jpg` is, which may not be the approved cover. The check lives in the CLI, right after argument parsing and before `buildPostFrontmatter`, so the library keeps its English contract and its tests. `--help` is handled first in the argument loop (prints `USAGE` to stdout, exit 0). **Language (decided).** The mix is intended: the story's acceptance criterion asks for the `--cover` path error in Spanish, and `--help` goes to stdout, where the repository's owner-facing reports are Spanish, so `USAGE` is Spanish. The error keeps the `blog-scaffold: ` prefix on stderr like every other message. All other existing messages of the script and of `buildPostFrontmatter` stay in English and are not translated in this story (their tests assert them). The skill gets one sentence in step 3 and one paragraph after the marked block in step 4; the block itself and its placeholders stay byte-identical.

**Files (all layer `app`):**

| Action | Path | What |
|---|---|---|
| modify | `scripts/blog-scaffold.mjs` | `USAGE` constant (Spanish lines for `--cover`), `--help` flag, `coverPathMessage(value)` check before `buildPostFrontmatter`, header comment |
| modify | `tests/blog-scaffold.test.js` | tests for path, backslash path, `--help` |
| modify | `.claude/skills/blog-pipeline/SKILL.md` | step 3 `- Portada:` sentence; step 4 paragraph after the marked block (shared path routed to `app`) |
| modify | `tests/blog-pipeline-skill.test.js` | step 4 text assertion |

**Interfaces.**

```js
// scripts/blog-scaffold.mjs
const USAGE; // multi-line string; contains: --cover <fichero>  solo el nombre del fichero de la portada, que debe estar en src/assets/blog/ (sin ruta), p. ej. diferencia-entre-seo-y-sem.jpg
// stderr on a path, exit 1:
// blog-scaffold: --cover espera solo el nombre del fichero de la portada, que debe estar en src/assets/blog/ (por ejemplo --cover "diferencia-entre-seo-y-sem.jpg"), no una ruta: <value>
```

Skill text (English, like the rest of the skill), after the block: "`--cover` takes only the file name of the cover saved in step 3, without any path: for `src/assets/blog/diferencia-entre-seo-y-sem.jpg` pass `--cover \"diferencia-entre-seo-y-sem.jpg\"`. A path makes the script stop with a message." Step 3 item 4 becomes "Record `- Portada: <file> | alt: <texto>` in `esquema.md`, where `<file>` is the bare file name (for example `diferencia-entre-seo-y-sem.jpg`)."

**Data.** None.

**Test plan (TDD order).**

1. `tests/blog-scaffold.test.js` (RED first):
   - `--cover src/assets/blog/mi-tema.jpg` (no `--write`): exit 1, stdout empty, stderr matches `/solo el nombre del fichero/` and `/src\/assets\/blog\//` (scenario "Path in --cover"); same with `--write --outline <approved>`: no post file (same scenario).
   - `--cover assets\\mi-tema.jpg`: exit 1, same message (scenario "Windows-style path").
   - `--help`: exit 0, stdout matches `/--cover/` and `/src\/assets\/blog\//` (scenario "Help documents the rule").
   - Existing "CLI without --write prints the frontmatter" stays as the regression for "Bare file name unchanged".
2. `tests/blog-pipeline-skill.test.js`: slice `## Step 4` to `## Step 5`; assert it contains "only the file name", "src/assets/blog/" and "diferencia-entre-seo-y-sem.jpg" (scenario "Draft step explains --cover"); existing block tests cover "Marked scaffold block still runs".

**Real-browser / e2e checks.** None (no site output).

**ADRs relied on.** ADR 0020 (blog content pipeline).

## Risks / Trade-offs

- A file name that legitimately contains a backslash is rejected: acceptable, cover names are kebab-case slugs.
- Overlap with NRD-387 and NRD-388 in step 4 of `SKILL.md`: this story merges first; the others append their lines to the numbered run list and below, so a rebase conflict, if any, is a one-line merge.

## UI spec

**No user-visible site UI changes.** The story changes `scripts/blog-scaffold.mjs`, its tests and the blog-pipeline skill text; no page, component, layout, style or token changes. Nothing to design for the site (screens, states, responsive, interactions, accessibility and GEO: n/a). The user-facing surface is the CLI's `--help` and its error on a path in `--cover`, read by the owner or the pipeline agent.

### CLI copy of `blog-scaffold.mjs`

- **Error on a path** (stderr, exit 1): the exact Spanish string in Interfaces, with the offending value last so it stays visible even when wrapped. It says what to pass, where the file must be and gives a copyable example; keep it on one line.
- **Language**: the `--cover` error and the `--cover` line of `USAGE` are Spanish as the design fixes; the other existing messages of the script stay as they are (do not translate them in this story). Confirmed by the Tech Lead (2026-11-29): Spanish only for the `--cover` error and the `--help` text (stdout); other stderr messages stay English with the `blog-scaffold: ` prefix.
- **`--help`** (stdout, exit 0): first line `Uso: node scripts/blog-scaffold.mjs [opciones]`, then one option per line aligned in two columns (`--flag <valor>` then its description), `--cover` with the exact text in Interfaces. Confirmed: the whole `--help` text is Spanish; a usage line and aligned columns are the conventional, scannable form. Other options' descriptions are short Spanish phrases naming the expected value.
- **Skill text**: the English sentences given under Interfaces, verbatim; the marked block stays byte-identical.
