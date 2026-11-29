## Why

Story [NRD-388](https://nuriaromerodev.atlassian.net/browse/NRD-388) (split from NRD-386, point 4, preview). The owner cannot see a draft (`draft: true`) as it will look once published, with its cover and body images, before approving it in the blog pipeline: drafts are never built (`src/pages/blog/[slug].astro:7`) and the deploy budget rules out deploy previews (ADR 0009).

## What Changes

- New explicit local switch: environment variable `BLOG_DRAFT_PREVIEW=1`, read by `isDraftPreview(env)` in the new `src/lib/draft-preview.ts`. It is on only when the variable is exactly `1` **and** `CONTEXT` is not `production` (Netlify's production build), so it can never act in production even if set there.
- With the switch on, `getStaticPaths` of `src/pages/blog/[slug].astro` also returns drafts; `BlogPostLayout` renders them with the same template plus a visible "Borrador" badge, and passes `noindex` to `Layout` (robots `noindex, nofollow`, no canonical, no `og:url`).
- Drafts stay out of `/blog/`, `rss.xml` and `llms.txt` in every mode (their `!data.draft` filters do not change), and `astro.config.mjs` excludes draft slugs from the sitemap by frontmatter, so even a preview build never lists them.
- `pnpm dev:borradores` runs `BLOG_DRAFT_PREVIEW=1 astro dev`; the blog-pipeline skill's draft step says how to open `/blog/<slug>/` with it.
- `tests/helpers/isolated-build.mjs` drops an inherited `BLOG_DRAFT_PREVIEW`, so the NRD-327 drafts test keeps its meaning whatever the developer's shell holds; `tests/blog-drafts.test.js` is not edited.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `blog-drafts`: adds a local, never-in-production preview of drafts.
- `blog-pipeline-skill`: the draft step tells how to open the preview.

## Impact

- Files: `src/lib/draft-preview.ts` (new), `src/pages/blog/[slug].astro`, `src/layouts/BlogPostLayout.astro` (markup and scoped style), `astro.config.mjs`, `package.json`, `tests/helpers/isolated-build.mjs`, `tests/blog-draft-preview.test.js` (new), `.claude/skills/blog-pipeline/SKILL.md` (step 4), `tests/blog-pipeline-skill.test.js`.
- Production output: unchanged (the switch is off without the variable and always off with `CONTEXT=production`; the sitemap filter removes nothing because drafts are not built there).
- Specialists: `seo-review`, `ux-review`, `a11y-responsive` (pages, layouts, styles, `astro.config.mjs`). The badge is UI: the `tl` skill runs the ux-designer for a `## UI spec`.
- No dependency, no Netlify or `public/_headers` change, no deploy preview.
- **Overlaps** (merge order NRD-389 -> NRD-387 -> NRD-388 -> NRD-386 -> NRD-390):
  - `.claude/skills/blog-pipeline/SKILL.md` step 4: NRD-389 adds a paragraph after the scaffold block, NRD-387 adds the first item of the run list; this story adds one item after "Write the body" and before the run list. Rebase after both.
  - `package.json`: NRD-387 edits the `check:seo*` lines; this story adds `dev:borradores` after `dev`.
  - `tests/blog-pipeline-skill.test.js`: append at the end.
- No radical change.

## Out of scope

- Netlify deploy previews or branch deploys, any hosted preview.
- Showing drafts in `/blog/`, RSS, sitemap or `llms.txt`.
- Changing `draft` handling in `rss.xml.ts` or `blog/index.astro`.
