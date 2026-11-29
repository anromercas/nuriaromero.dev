## Why

Story [NRD-403](https://nuriaromerodev.atlassian.net/browse/NRD-403). `blog-pipeline` only serves new posts: `scripts/blog-scaffold.mjs` refuses an existing file and the skill forbids any other write under `src/content/blog/`. Four published posts (NRD-404 to NRD-407) need the same treatment the SEO vs SEM post got (topic, outline, cover, draft, each approved by the owner) without changing their URL or sending them back to draft.

## What Changes

- New deterministic script `scripts/blog-revise.mjs` (pure core `scripts/lib/post-revise.mjs`): on a published post it sets `updatedDate` and, when given, the title, description and cover; it keeps the file path (URL), `pubDate`, the body and the absence of `draft`, and refuses drafts, missing posts and unapproved outlines.
- The publish approval guard also lists a PR that changes the content of a published post (reason `revised`), so step 5 of revise mode is the owner's `publish-approved` label and merge, as for a new post. This tightens a merge guardrail (ADR 0022, amending ADR 0021).
- `.claude/skills/blog-pipeline/SKILL.md` gets a "Revise mode (published post)" section that reuses steps 1 to 5 on an existing slug with the same approval stops and the same step 4 checks, plus the check-seo-18 baseline regeneration and the `public/llms.txt` line.
- `seo/contenido/README.md` documents the `- Modo: revisión` field.

## Capabilities

### New Capabilities

- `blog-post-revision`: revising a published post (script contract: what changes, what is kept, what is refused).

### Modified Capabilities

- `blog-pipeline-skill`: the skill gains revise mode and its write rule allows `blog-revise.mjs`.
- `publish-approval-guard`: a content change to a published post needs the owner's label.

## Impact

- New files: `scripts/blog-revise.mjs`, `scripts/lib/post-revise.mjs`, `tests/blog-revise.test.js`, `docs/adr/0022-revising-published-posts.md`.
- Modified: `scripts/lib/publish-approval.mjs`, `tests/publish-approval.test.js`, `.claude/skills/blog-pipeline/SKILL.md`, `seo/contenido/README.md`, `tests/blog-pipeline-skill.test.js`, `docs/adr/README.md`.
- No new dependency, no page, no change to `.github/workflows/ci.yml` (the guard runs the base copy of the script, so the stricter rule takes effect once this story is in `develop`).
- Guardrail change to call out: after this story, any PR that edits a published post (including technical fixes) needs the owner's `publish-approved` label before `verify` passes, so `merge.auto` cannot merge it.

## Out of scope

- Revising any specific post (NRD-404 to NRD-407 do that).
- A revise path for drafts (a draft keeps going through step 4 as usual).
- Changing the slug or URL of a post, redirects, or `draft`.
- Changing `.github/workflows/ci.yml`, `merge.auto` or `ci.requiredChecks`.
