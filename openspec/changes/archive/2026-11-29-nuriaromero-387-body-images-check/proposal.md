## Why

Story [NRD-387](https://nuriaromerodev.atlassian.net/browse/NRD-387) (split from NRD-386, point 4, checks). A draft (`draft: true`) is not built, so no check sees its images, and even for published posts only the cover has a guard (`check-seo-25`, NRD-328, 100 KB on generated files). The body diagram of the SEO vs SEM post (NRD-383, `src/assets/blog/diferencia-entre-seo-y-sem-resultados.svg`) shipped with no alt or weight control before publishing.

## What Changes

- New pure contract `scripts/lib/blog-body-images.mjs`: reads a post's source Markdown (frontmatter and fenced code removed), finds every body image (inline Markdown image syntax and `<img>` tags) and reports missing or blank alt text, a missing file, a remote image, a reference-style image and a source file heavier than 102400 bytes.
- New `scripts/check-seo-26.mjs`: runs the contract over every `src/content/blog/*.md` (published and drafts) or over the files given as arguments, with no build. It is added to `check:seo:dist` (and so to `pnpm check:seo` and CI `verify`) plus `check:seo-26` / `check:seo-26:dist` scripts.
- The blog-pipeline skill runs `node scripts/check-seo-26.mjs src/content/blog/<slug>.md` in the draft step, before the build.

## Capabilities

### New Capabilities

- `blog-body-images`: source-level guard for the images inside blog post bodies (alt text, file present, weight), drafts included.

### Modified Capabilities

- `blog-pipeline-skill`: the draft step runs the body image check.

## Impact

- Files: `scripts/lib/blog-body-images.mjs` (new), `scripts/check-seo-26.mjs` (new), `package.json`, `tests/blog-body-images.test.js` (new), `tests/check-seo-26.test.js` (new), `.claude/skills/blog-pipeline/SKILL.md` (step 4), `tests/blog-pipeline-skill.test.js`.
- CI: no workflow edit; `.github/workflows/ci.yml:64` already runs `pnpm check:seo:dist`, so adding the script to that chain puts it in `verify`.
- Today's posts pass: the only body image is the 2.9 KB SVG above, with alt text.
- **Overlaps** (merge order NRD-389 -> NRD-387 -> NRD-388 -> NRD-386 -> NRD-390):
  - `.claude/skills/blog-pipeline/SKILL.md` step 4 run list: NRD-389 edits the scaffold paragraph above it, NRD-388 adds the preview line below it. This story adds one item at the top of the run list.
  - `package.json`: NRD-388 adds `dev:borradores` near `dev`; this story edits the `check:seo:dist` chain and adds two scripts after `check:seo-25:dist`. Different lines.
  - `tests/blog-pipeline-skill.test.js`: append new tests at the end.
- No radical change, no dependency.

## Out of scope

- Optimising or resizing body images, or moving them to `<Picture>`.
- Checking images in built HTML (`check-seo-25` keeps the cover).
- Image dimensions or layout shift of body images.
