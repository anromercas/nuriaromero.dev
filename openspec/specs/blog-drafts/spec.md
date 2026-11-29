# blog-drafts Specification

## Purpose
Guarantee that a blog post marked `draft: true` stays out of every public output of the site (pages, sitemap, RSS feed, blog listing and llms.txt), so drafts can be committed on a branch for owner review without publishing them.

## Requirements

### Requirement: Draft posts are never published

A blog post with `draft: true` in its frontmatter SHALL NOT produce a page under `dist/blog/<slug>/`, and its URL SHALL NOT appear in any `dist/sitemap-*.xml`, in `dist/rss.xml`, in `dist/blog/index.html` or in `dist/llms.txt`. A unit test SHALL prove it on a real build that contains a draft fixture and a published control post.

#### Scenario: Draft fixture stays out of every output

- **WHEN** an isolated build contains the fixture post `borrador-de-prueba` with `draft: true`
- **THEN** `dist/blog/borrador-de-prueba/index.html` does not exist and `/blog/borrador-de-prueba/` appears in none of the sitemap files, `rss.xml`, `blog/index.html` and `llms.txt`

#### Scenario: Published control reaches the outputs

- **WHEN** the same build contains `publicado-de-prueba` with `draft: false` and the same body
- **THEN** its page exists and its URL appears in a sitemap file, in `rss.xml` and in `blog/index.html`, which proves the test can see a leak

#### Scenario: Hand-kept llms.txt never links a draft

- **WHEN** `public/llms.txt` is compared with the posts in `src/content/blog/`
- **THEN** it links no slug whose frontmatter has `draft: true`

#### Scenario: A filter is removed

- **WHEN** the `!data.draft` filter is removed from `src/pages/rss.xml.ts` (locally, to observe RED)
- **THEN** `node --test tests/blog-drafts.test.js` fails naming `rss.xml`

### Requirement: Drafts can be previewed locally with an explicit switch

`isDraftPreview(env)` in `src/lib/draft-preview.ts` SHALL return true only when `env.BLOG_DRAFT_PREVIEW` is exactly `"1"` and `env.CONTEXT` is not `"production"`. When it is true, a draft post SHALL be rendered at `/blog/<slug>/` with the same layout as a published post, a visible badge marked `data-draft-badge` with the text "Borrador", and `<meta name="robots" content="noindex, nofollow">`. Without the switch, every output SHALL stay as the "Draft posts are never published" requirement states.

#### Scenario: Preview build renders the draft

- **WHEN** an isolated build runs with `BLOG_DRAFT_PREVIEW=1`, `CONTEXT` empty and the fixture draft `borrador-de-prueba`
- **THEN** `dist/blog/borrador-de-prueba/index.html` exists, has one `h1` with the draft title, the `data-draft-badge` element with "Borrador" and the robots `noindex, nofollow` meta

#### Scenario: Switch value other than 1

- **WHEN** `isDraftPreview` gets `BLOG_DRAFT_PREVIEW` set to `"true"` or empty
- **THEN** it returns false

#### Scenario: Default build unchanged

- **WHEN** `node --test tests/blog-drafts.test.js` runs, unedited, with or without `BLOG_DRAFT_PREVIEW` exported in the shell
- **THEN** it passes

### Requirement: The draft preview never reaches production

The switch SHALL have no effect when `CONTEXT` is `production`, even with `BLOG_DRAFT_PREVIEW=1`.

#### Scenario: Production build with the variable set

- **WHEN** an isolated build runs with `BLOG_DRAFT_PREVIEW=1` and `CONTEXT=production`
- **THEN** `dist/blog/borrador-de-prueba/index.html` does not exist

### Requirement: A previewed draft stays out of every listing

Even with the switch on, a draft's URL SHALL NOT appear in any `dist/sitemap-*.xml`, in `dist/rss.xml`, in `dist/blog/index.html` or in `dist/llms.txt`. `astro.config.mjs` SHALL exclude from the sitemap every `/blog/<slug>/` whose source frontmatter has `draft: true`.

#### Scenario: Preview build keeps the draft unlisted

- **WHEN** the preview build of the first scenario completes
- **THEN** `/blog/borrador-de-prueba/` is absent from the sitemap files, `rss.xml`, `blog/index.html` and `llms.txt`, while the published control post is in the sitemap
