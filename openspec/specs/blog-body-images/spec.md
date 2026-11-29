# blog-body-images Specification

## Purpose
Guard the images inside blog post bodies at source level, drafts included and without a build: every body image has alt text and is a local file within the 100 KB weight limit of the covers, checked by `scripts/check-seo-26.mjs` in CI and in the blog pipeline's draft step.

## Requirements

### Requirement: Every body image has alt text

`bodyImageFailures` in `scripts/lib/blog-body-images.mjs` SHALL read each post's source Markdown, ignoring frontmatter and fenced code blocks, and SHALL report a failure naming the post file, the line and the image source for every body image (inline Markdown image or `<img>` tag) whose alt text is missing or blank. Drafts SHALL be checked the same as published posts.

#### Scenario: Image without alt

- **WHEN** a post body holds an inline image with empty alt text pointing to an existing 2 KB file
- **THEN** the result has one failure naming the post, the line and the image, mentioning the alt text

#### Scenario: HTML img without alt

- **WHEN** a post body holds `<img src="../../assets/blog/x.svg">` with no `alt`
- **THEN** the result has one failure for the missing alt

#### Scenario: Image in a code block

- **WHEN** an image syntax appears only inside a fenced code block
- **THEN** it is not checked and causes no failure

#### Scenario: Draft with a bad image

- **WHEN** the post has `draft: true` and a body image without alt
- **THEN** the result has the same failure as for a published post

### Requirement: Every body image is a local file within the weight limit

The contract SHALL report a failure for every body image that points to a remote URL (`http:`, `https:` or `//`), is reference-style (`![alt][id]`), points to a missing file, or points to a file over the limit. The limit SHALL be 102400 bytes (the cover guard's), measured on the source file and documented in the module.

#### Scenario: Image too heavy

- **WHEN** a post body holds an image with alt text whose file is 150000 bytes
- **THEN** the result has one failure naming the image, its size and the 102400 byte limit

#### Scenario: Correct image

- **WHEN** a post body holds an image with alt text whose file exists and is 2900 bytes
- **THEN** the result has no failure

#### Scenario: Missing or remote file

- **WHEN** a post body holds an image pointing to a file that does not exist, and another pointing to `https://example.com/x.png`
- **THEN** the result has one failure for each, naming the missing file and the remote image

### Requirement: The body image check runs without a build and in CI

`scripts/check-seo-26.mjs` SHALL apply the contract to every `src/content/blog/*.md`, or only to the files given as arguments, resolving relative image paths from the post's folder and root-absolute paths from `public/`, without reading `dist/`. It SHALL print each failure prefixed with `check-seo-26:` and exit 1 when there is any, and otherwise print how many images it checked and exit 0. `package.json` SHALL include it in `check:seo:dist` and define `check:seo-26` and `check:seo-26:dist`.

#### Scenario: Draft checked before publishing

- **WHEN** the check runs on a draft file whose body image has no alt, with no `dist/` present
- **THEN** it exits 1 and prints the post file and the image

#### Scenario: Today's posts pass

- **WHEN** the check runs with no arguments on the repository
- **THEN** it exits 0

#### Scenario: Part of the SEO checks

- **WHEN** the test reads `package.json`
- **THEN** the `check:seo:dist` script runs `node scripts/check-seo-26.mjs`
