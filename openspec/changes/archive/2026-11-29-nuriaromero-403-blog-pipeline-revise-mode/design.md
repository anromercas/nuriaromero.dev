## Context

Story [NRD-403](https://nuriaromerodev.atlassian.net/browse/NRD-403), milestone M3 (epic NRD-4). Blocks NRD-404, NRD-405, NRD-406 and NRD-407.

- `.claude/skills/blog-pipeline/SKILL.md` ("Before you start") forbids writing under `src/content/blog/` except through `scripts/blog-scaffold.mjs`; the scaffold (`scripts/blog-scaffold.mjs:97-105`) fails with `<path> already exists` for a published post and always writes `draft: true` (`scripts/lib/post-frontmatter.mjs:57-71`).
- Published posts have no `draft` line (for example `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md:1-11`: `title`, `description`, `pubDate`, `updatedDate`, `tags`, `cover.src`, `cover.alt`). The schema default of `draft` is `false` (`src/content/blog-schema.ts`).
- `scripts/lib/blog-posts.mjs` exports `isDraft` (strict) and `wasDraft` (lenient, for the "before" side). `scripts/lib/publish-approval.mjs` `publishedPosts` skips any change whose before side is published (`if (before !== null && !wasDraft(before)) continue;`), so a PR that rewrites a published post passes `verify` with no owner label and `merge.auto` (`.claude/harness.json`) merges it. The guard step of `.github/workflows/ci.yml:40-58` runs the merge-base copy of `scripts/`.
- `scripts/check-seo-18.mjs` freezes title, description, canonical, Article and BreadcrumbList JSON-LD, body text and links of every built post in `tests/fixtures/blog-posts.baseline.json`; an intended edit regenerates it with `pnpm build && node scripts/check-seo-18.mjs --write`.
- `public/llms.txt:27-31` lists each post with its title and a one-line summary; `tests/blog-pipeline-skill.test.js` runs the marked scaffold block of the skill against a temporary root (`scaffoldArgv`).
- Freshness: `updatedDate` drives "Actualizado el", `Article.dateModified` and the sitemap `lastmod` (ADR 0017, invariant "Sitemap ... lastmod only from blog frontmatter").

## Goals / Non-Goals

**Goals:** improve a published post through the same five owner stops without changing its URL or `pubDate` and without sending it back to draft; keep the frontmatter edit deterministic (a tested script); make the final stop (owner's merge) enforceable as it is for new posts.

**Non-Goals:** revising any concrete post; drafts; renaming slugs; changing the CI workflow or `merge.auto`.

## Decisions

**Approach.** Revise mode reuses steps 1 to 4 of the skill on an existing slug: `tema.md` and `esquema.md` are written in `seo/contenido/<slug>/` with `- Modo: revisión` (no idea queue, no shortlist: the post already owns its keyword in `keywordOwners`, ADR 0012), the cover follows step 3 and replaces `src/assets/blog/<slug>.<ext>`, and step 4 runs a new script `scripts/blog-revise.mjs` instead of the scaffold. The script only touches frontmatter lines (`updatedDate`, and optionally `title`, `description`, `cover.src`, `cover.alt`) by line replacement, never reserialising, so the body and every other line are byte-identical; the model then rewrites the body as in step 4. It refuses drafts (a draft continues through step 4 normally), missing posts and unapproved outlines, mirroring the scaffold's gates. To keep "Aprobación 5 (publicación)" real under `merge.auto`, the publish approval guard also lists a content change to a published post with reason `revised`, so `verify` fails until the owner applies `publish-approved` (ADR 0022). This is a stricter rule, not a looser one, and no workflow file changes.

**Skill text** (to add to `SKILL.md` after step 5, in English; owner-facing artifacts stay in Spanish):

- Input: the slug of a published post (`src/content/blog/<slug>.md` without `draft: true`) and the post's tracker story `<KEY>`. Branch `feat/<KEY>-<slug-of-story>` from `develop`.
- Step 1: `tema.md` from the template with `- Modo: revisión (publicado el <pubDate>)` after `Slug`; keyword = the term the post owns; volume measured fresh with source and date. Stop "Aprobación 1 (tema)".
- Step 2: `esquema.md` with the same `Slug`; keep the post's registered signals (intent headings and `descriptionSignal` of its `intentMatrix` row, and anything its `tests/*-post-intent.test.js` pins); lint. Stop "Aprobación 2 (esquema)".
- Step 3: same rules as step 3; replace the existing cover file (same name when the extension is the same; if it changes, delete the old file in the same commit) and its entry in `src/assets/blog/credits.json` (`origin`, `libraryId`, `source`, `generatedAt`, `crop`; `tests/blog-covers-content.test.js`). Stop "Aprobación 3 (portada)".
- Step 4: marked block `<!-- blog-pipeline:revise -->`:

  ```bash
  node scripts/blog-revise.mjs --slug "<slug>" --date "<date>" --title "<title>" --description "<description>" --cover "<cover>" --alt "<alt>" --outline "seo/contenido/<slug>/esquema.md" --write
  ```

  (`--title`, `--description`, `--cover`/`--alt` may be dropped when unchanged; `<date>` is the revision date, which becomes `updatedDate`). Then rewrite the body; run the same five checks of step 4, plus the post's intent test; regenerate the baseline with `pnpm build && node scripts/check-seo-18.mjs --write`; update the post's line in `public/llms.txt` when the title or description changed; voice checklist; commit `seo/contenido/<slug>/`, the cover, the post, the baseline and `public/llms.txt` by exact path. Stop "Aprobación 4 (borrador)".
- Step 5: PR into `develop`; `verify` fails until the owner applies `publish-approved` (the PR revises a published post); only the owner applies it; the skill never adds it. "Aprobación 5 (publicación)" is her merge.
- Resume in revise mode: the post exists, so step 4 is current when the outline has an approved `- Portada:` and the post's `updatedDate` is earlier than the outline approval date.
- "Before you start" rule becomes: never write under `src/content/blog/` except through `scripts/blog-scaffold.mjs` or, in revise mode, through `scripts/blog-revise.mjs` followed by the body of that same post.

**Files** (all layer `app`; `.claude/skills/blog-pipeline/SKILL.md` and `seo/contenido/README.md` are shared paths routed to `app`):

| Action | Path | What |
|---|---|---|
| create | `scripts/lib/post-revise.mjs` | `revisePostFrontmatter` |
| create | `scripts/blog-revise.mjs` | CLI with gates, Spanish `USAGE`, `--help` |
| create | `tests/blog-revise.test.js` | helper and CLI tests |
| modify | `scripts/lib/publish-approval.mjs` | `revised` reason in `publishedPosts`, message in `checkPublishApproval` |
| modify | `tests/publish-approval.test.js` | revised cases (unit and CLI) |
| modify | `.claude/skills/blog-pipeline/SKILL.md` | revise section, marked revise block, write rule |
| modify | `seo/contenido/README.md` | "Revisar un post publicado" section, `- Modo: revisión` |
| modify | `tests/blog-pipeline-skill.test.js` | revise section and marked block tests |
| create (TL) | `docs/adr/0022-revising-published-posts.md`, index row in `docs/adr/README.md` | written with this design |

**Interfaces.**

```js
// scripts/lib/post-revise.mjs
/**
 * @param {string} source  full Markdown of a published post
 * @param {{ updatedDate: string, title?: string, description?: string,
 *           cover?: { file: string, alt: string } }} input
 * @returns {{ text: string, changed: string[] }}  changed: keys whose line was rewritten, always in the order
 *   "updatedDate", "title", "description", "cover.src", "cover.alt" (updatedDate always present), e.g. ["updatedDate","title"];
 *   the CLI prints it as is, joined by ", "
 * @throws Error on draft, missing frontmatter, bad or backward date, blank value, bad cover
 */
export function revisePostFrontmatter(source, input) {}
```

CLI: `node scripts/blog-revise.mjs --slug <s> --date <YYYY-MM-DD> --outline <esquema.md> [--title <t>] [--description <d>] [--cover <file> --alt <text>] [--root <dir>] [--write] [--help]`; stderr prefix `blog-revise: `; exit 0 / 1. Reuse `lintOutline`, `parseOutline`, `isApproved` (`scripts/lib/outline-lint.mjs`), `COVER_EXTENSIONS` (`scripts/lib/post-frontmatter.mjs`), `wasDraft` (`scripts/lib/blog-posts.mjs`); the cover path message mirrors `coverPathMessage` of the scaffold.

`publishedPosts(changes)` keeps its signature; entries gain `reason: "revised"` when `before !== null && !wasDraft(before) && !isDraft(after) && before !== after`. Message for `revised`: `Publish approval guard: <path> revises a published post and the PR lacks the GitHub label "publish-approved". Only the owner adds it.` (with the label: `... revises a published post, approved by the GitHub label "publish-approved".`). The no-op message becomes `Publish approval guard: no blog post is published or revised in this PR.`

**Data.** No schema, storage or settings change. `tests/fixtures/blog-posts.baseline.json` is untouched by this story.

**Test plan (TDD order).**

1. `tests/blog-revise.test.js` (RED, task 1.1): helper scenarios "Only the update date", "Post without updatedDate", "Title, description and cover", "Draft refused" (also a `draft: True` ambiguous line), "Date going back refused", invalid date, date before `pubDate`, blank title, cover with a path or a bad extension; CLI scenarios "Revision written in place", "Missing post", "Pending outline", slug mismatch, lint failure, `--cover` without `--alt`, missing cover file, no `--write` prints and does not write, `--help` exits 0. Fixtures built in `mkdtemp` roots like `tests/blog-scaffold.test.js`.
2. `tests/publish-approval.test.js` (RED, task 2.1): "Published post revised" unit case (move `{ before: flipped, after: flipped + "more" }` out of the "ignores" test, and add a published post with no `draft` line edited); CLI body-only edit of a published post without label exits 1 naming the path and `publish-approved`, with the label exits 0; existing "renamed published post" case stays listed-nothing.
3. `tests/blog-pipeline-skill.test.js` (RED, task 3.1): "Section present with its stops", "Revise block as the skill calls it" (fill placeholders like `scaffoldArgv`), "Checks named"; existing scaffold-block tests stay green.

**Real-browser / e2e checks.** None: no page, layout or style changes.

**ADRs relied on.** 0006 (TDD), 0012 (keyword ownership), 0017 (freshness), 0020 (pipeline), 0021 (publish guard), new 0022 (revising published posts).

## Owner-account actions (executed by the orchestrator)

- Applying `publish-approved` to a revise PR and merging it - **hard limit**: owner decision by ADR 0021/0022; no agent applies the label.

## Risks / Trade-offs

- **Stricter guard on every edit of a published post.** Any future PR that touches a published post (a link fix, a typo) now needs the owner's label before `verify` passes, so `merge.auto` stops for it. Accepted: blog text is the owner's voice and the story asks for the same approval stops; the alternative (trigger only on `updatedDate` changes) is cheaper but bypassable. Called out for the human in the report.
- **Line-based frontmatter edit.** A post with an unusual frontmatter (multi-line title) would not match; the helper throws instead of guessing (no current post has one).
- **Baseline conflicts.** NRD-404 and NRD-405 both regenerate `tests/fixtures/blog-posts.baseline.json`; merging them one after the other needs a rebuild of the baseline on the second branch.

## UI spec

**No visitor-facing UI.** This story changes no page, layout, component, token or style under `src/components`, `src/layouts` or `src/pages`; the only post change a revise run produces is content inside the existing `src/layouts/BlogPostLayout.astro`, whose "Actualizado el" line already renders `updatedDate`. Checklist items 1-3, 5-9 for visitors: n/a.

What the owner sees is text in the pipeline session, the CLI and the CI log. It reuses the conventions already in use: Spanish `USAGE` and owner-facing artifacts, English `blog-revise: ` stderr diagnostics like `blog-scaffold: `, and the bold stop names of `.claude/skills/blog-pipeline/SKILL.md`.

### Owner stops (pipeline session)

- The five stops keep their exact names: **Aprobación 1 (tema)**, **Aprobación 2 (esquema)**, **Aprobación 3 (portada)**, **Aprobación 4 (borrador)**, **Aprobación 5 (publicación)**. No new stop, no renamed stop.
- Each stop in revise mode opens with one line telling the owner which post she is revising, before the artifact. Assumption: she must not confuse a revision with a new post at the approval moment. Exact string: `Revisión del post publicado «<title>» (/blog/<slug>/, publicado el <pubDate>).`
- Aprobación 4 (borrador) lists, in this order: the frontmatter keys `blog-revise.mjs` reported as changed (its `changed` array), the five checks and the intent test with their results, the voice checklist, and whether `public/llms.txt` was updated. Assumption: what changed comes first because she is approving a diff of a live page, not a new page.
- Aprobación 5 (publicación) PR body states in Spanish that the PR revises a published post, that `verify` stays red until she applies `publish-approved`, and that merging updates the live page and its "Actualizado el" date. Assumption: mirrors the new-post PR body rule of step 5. Exact line: `Este PR revisa un post ya publicado: verify falla hasta que añadas la etiqueta publish-approved; al fusionarlo cambia la página en vivo y su fecha «Actualizado el».`

### `scripts/blog-revise.mjs` output

- `USAGE` in Spanish, same layout and column alignment as `scripts/blog-scaffold.mjs` `USAGE`, header `Uso: node scripts/blog-revise.mjs [opciones]`, with these option lines (Assumption: wording follows the scaffold's lines):
  - `--slug <slug>         slug del post publicado`
  - `--date <AAAA-MM-DD>   fecha de la revisión (pasa a updatedDate)`
  - `--outline <fichero>   esquema.md aprobado (obligatorio)`
  - `--title <texto>       título nuevo (opcional)`
  - `--description <texto> descripción nueva (opcional)`
  - `--cover <fichero>     ` followed by the same text as the scaffold's `--cover` line, plus `(opcional, con --alt)`
  - `--alt <texto>         texto alternativo de la portada nueva`
  - `--root <directorio>   raíz del repositorio (por defecto, el directorio actual)`
  - `--write               reescribe el frontmatter de src/content/blog/<slug>.md`
  - `--help                muestra esta ayuda`
- Success with `--write`: `blog-revise: updated src/content/blog/<slug>.md (<keys>)`, `<keys>` the `changed` array joined by `, `. Assumption: parallel to `blog-scaffold: wrote <path>`, with the changed keys so the owner's Aprobación 4 list comes from the script.
- Without `--write`: print the resulting frontmatter only and nothing else; no file written.
- Errors: one line each, `blog-revise: ` prefix, exit 1, naming the offending value and the fix. The cover path error reuses the scaffold's `coverPathMessage` text verbatim. A draft refusal tells the next step: `blog-revise: src/content/blog/<slug>.md is a draft; continue it through the normal step 4 of the pipeline`. Assumption: the other error strings are the developer's call within this one-line pattern.

### CI guard messages

Exact strings are fixed by the Interfaces section above; no UI addition.

### Accessibility, responsive, interactions

n/a: terminal and PR text only.
