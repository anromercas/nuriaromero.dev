# blog-post-revision Specification

## Purpose
Revising a published blog post through `scripts/blog-revise.mjs` (pure core `scripts/lib/post-revise.mjs`), the frontmatter step of the `blog-pipeline` revise mode: it sets `updatedDate` and, when given, the title, description and cover, keeps the URL, `pubDate`, the body and the absence of `draft`, and refuses drafts, missing posts and unapproved outlines (ADR 0022).

## Requirements

### Requirement: Revising a published post sets the update date and keeps the rest

`revisePostFrontmatter(source, { updatedDate, title, description, cover })` in `scripts/lib/post-revise.mjs` SHALL set `updatedDate` (replacing its line, or inserting it right after `pubDate`) and, only when given, replace the `title`, `description`, `cover.src` and `cover.alt` lines. Every other byte of the source, including `pubDate` and the body, SHALL be unchanged.

#### Scenario: Only the update date

- **WHEN** a published post with `pubDate: 2026-07-07` and `updatedDate: 2026-11-19` is revised with `updatedDate` `2026-12-02` and nothing else
- **THEN** the result differs from the source only in the `updatedDate` line, which reads `updatedDate: 2026-12-02`

#### Scenario: Post without updatedDate

- **WHEN** a published post without `updatedDate` is revised with `2026-12-02`
- **THEN** the line `updatedDate: 2026-12-02` is inserted right after the `pubDate` line and the body is byte-identical

#### Scenario: Title, description and cover

- **WHEN** the revision also passes a title, a description and `cover: { file: "x.jpg", alt: "Texto alternativo" }`
- **THEN** the `title` and `description` lines hold the JSON-quoted new values, `cover.src` is `"../../assets/blog/x.jpg"` and `cover.alt` the new alt

### Requirement: Revision never touches the draft flag

`revisePostFrontmatter` SHALL NOT add, remove or change any `draft` line, so a revised post stays published.

#### Scenario: No draft line written

- **WHEN** a published post without a `draft` line is revised with every option
- **THEN** the result has no `draft` line and `isDraft(result)` is false

### Requirement: Revision refuses drafts and incoherent input

`revisePostFrontmatter` SHALL throw when the source has no frontmatter, when `wasDraft(source)` of `scripts/lib/blog-posts.mjs` is true, when `updatedDate` is not a real `YYYY-MM-DD` date or is earlier than `pubDate` or the existing `updatedDate`, when a given title or description is blank, or when a given cover is not a bare file name with one of `COVER_EXTENSIONS` or has a blank alt.

#### Scenario: Draft refused

- **WHEN** the source frontmatter has `draft: true`
- **THEN** the function throws a message saying the post is a draft and must go through step 4 of the pipeline

#### Scenario: Date going back refused

- **WHEN** the existing `updatedDate` is `2026-11-19` and the revision passes `2026-11-01`
- **THEN** the function throws naming both dates

### Requirement: The revise CLI prints by default and writes in place

`node scripts/blog-revise.mjs --slug <s> --date <d> --outline <esquema.md> [--title] [--description] [--cover <file> --alt <text>] [--root <dir>] [--write]` SHALL print the revised frontmatter without writing when `--write` is absent, and with `--write` SHALL rewrite `src/content/blog/<slug>.md` in place. `--help` SHALL print a Spanish usage text and exit 0.

#### Scenario: Revision written in place

- **WHEN** the CLI runs with `--write`, an existing published post, an approved lint-clean outline with the same slug and `--date 2026-12-02`
- **THEN** it exits 0, the post keeps its path and `pubDate`, has `updatedDate: 2026-12-02`, and no other file under `src/content/blog/` was created

#### Scenario: Dry run

- **WHEN** the CLI runs without `--write`
- **THEN** it prints the revised frontmatter and the post is byte-identical

### Requirement: The revise CLI refuses without an existing post and an approved outline

With `--write`, the CLI SHALL exit 1 without changing any file when `src/content/blog/<slug>.md` does not exist (naming `blog-scaffold.mjs` for new posts), when the outline fails `lintOutline`, is not approved or has another `Slug`, when `--cover` contains `/` or `\`, when only one of `--cover` and `--alt` is given, or when `src/assets/blog/<cover>` does not exist.

#### Scenario: Missing post

- **WHEN** the CLI runs with `--write` for a slug that has no post
- **THEN** it exits 1, names `blog-scaffold.mjs` and creates no file

#### Scenario: Pending outline

- **WHEN** the outline has `Estado: pendiente de aprobación`
- **THEN** the CLI exits 1 and the post is byte-identical
