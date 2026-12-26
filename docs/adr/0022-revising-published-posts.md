# 0022. Revising a published post: revise script, same owner stops, guard on revisions

- Status: Accepted (amended by 0024)
- Date: 2026-11-29
- Amends: ADR 0020 (pipeline rules) and ADR 0021 (publish approval guard)

## Context

ADR 0020 built `blog-pipeline` for new posts only: the scaffold refuses an existing file and the skill forbids any other write under `src/content/blog/`. NRD-404 to NRD-407 must bring four published posts to the level of the SEO vs SEM post with the owner approving each step, without changing their URL or sending them back to draft (NRD-403). ADR 0021 gates only the draft-to-published flip, so a PR that rewrites a published post passes `verify` and `merge.auto` merges it: the owner's final stop would not exist for a revision.

## Decision

- **Revise mode in the skill.** `.claude/skills/blog-pipeline/SKILL.md` has a "Revise mode (published post)" section that runs steps 1 to 5 on an existing slug with the same five approval points. `tema.md` and `esquema.md` in `seo/contenido/<slug>/` carry `- Modo: revisión`; the idea queue and the shortlist are skipped because the post already owns its keyword (ADR 0012).
- **Frontmatter through a script.** `scripts/blog-revise.mjs` (pure core `scripts/lib/post-revise.mjs`) is the only way revise mode changes frontmatter: it sets `updatedDate` and, when given, title, description and cover, by line replacement; it keeps the file path, `pubDate`, the body and the absence of `draft`, and refuses drafts, missing posts and unapproved outlines. The model then rewrites the body of that same post.
- **Guard on revisions.** The publish approval guard (`scripts/lib/publish-approval.mjs`) also lists a published post whose content changes in the PR (reason `revised`); `verify` fails until the owner applies `publish-approved`. A rename without content change and deletions are still not listed (deletions are covered by the "No URL breaks" invariant).
- **Same commit.** A revision regenerates `tests/fixtures/blog-posts.baseline.json` (`pnpm build && node scripts/check-seo-18.mjs --write`) and the post's line in `public/llms.txt` (when title or description change) in the post commit.

## Consequences

- Every PR that edits a published post, including a small technical fix, needs the owner's label; `merge.auto` stops for it. This is a deliberate tightening of the merge guardrail.
- Posts keep their URL, `pubDate` and backlinks; `updatedDate` moves `Article.dateModified`, "Actualizado el" and the sitemap `lastmod` only when the content really changes (ADR 0017).
- Two revisions in flight both regenerate the post baseline; the second one rebuilds it after the first merges.

## Evidence

- `scripts/blog-revise.mjs`, `scripts/lib/post-revise.mjs`, `tests/blog-revise.test.js`, `scripts/lib/publish-approval.mjs`, `tests/publish-approval.test.js`, `.claude/skills/blog-pipeline/SKILL.md` (NRD-403, `openspec/changes/archive/2026-11-29-nuriaromero-403-blog-pipeline-revise-mode/`).
