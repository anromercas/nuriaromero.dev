## MODIFIED Requirements

### Requirement: Seed files hold only titles and URLs of listed blogs

A seed file SHALL have `version` 1, `blog` (a listed id), `date` (YYYY-MM-DD) and `posts[]` whose entries hold only `title`, `url` and an optional `keyword`. Every `url` MUST be an absolute `https://` URL on the same site as the listed blog's `url` (same host, a leading `www.` ignored), whatever its path. A post that breaks a post rule SHALL be skipped and listed in the report with its URL and reason, while the other posts of the file still enter as seeds. An unlisted blog, a bad `version` or `date`, or `posts` that is not an array SHALL fail naming the file.

#### Scenario: Seed carries its source

- **WHEN** a valid seed file for `danillamazares` dated 2026-11-30 holds a post with title, URL and keyword
- **THEN** the parsed seed carries that URL and the date 2026-11-30

#### Scenario: Foreign URL or extra text

- **WHEN** a seed entry has a URL on another site than `https://danillamazares.com/`, or an `excerpt` field
- **THEN** that entry is not a seed, it is returned as rejected with its index, its URL and the reason, and its `excerpt` text is never kept or printed

#### Scenario: Post published at the root of the blog's site

- **WHEN** the weekly refresh runs with a seed file for `danillamazares` (index `https://danillamazares.com/blog/`) whose post URL is `https://danillamazares.com/como-hacer-seo-local/`
- **THEN** the post enters as a seed and the report lists it under «Semillas de blogs de referencia» with a seed status, not as discarded for its URL

#### Scenario: One invalid post does not sink the file

- **WHEN** the weekly refresh runs with a seed file holding a valid post, a post on another site and a post whose `url` is missing or not an absolute `https://` URL
- **THEN** the refresh exits 0, the valid post enters as a seed, and the report lists each invalid post under «Semillas de blogs de referencia» with its URL (or «sin dirección» when it has none) and a «descartada:» status naming the reason

#### Scenario: Reference files of 2026-12-14

- **WHEN** the weekly refresh runs on the reference files saved by the 2026-12-14 SEO run (`ref-danillamazares.json` with five posts at the root of `https://danillamazares.com/`, and `client-questions.json`) with no volume export
- **THEN** it exits 0 and lists the five posts under «Semillas de blogs de referencia», none discarded for its URL: «¿Cómo aparecer primero en Google Maps?» as «descartada: Intención con página propietaria» (the existing owned-page rule, which already covers «como aparecer en google maps»), and the other four as «pendiente de medir»

#### Scenario: File-level problems still fail

- **WHEN** a seed file names a blog that is not listed, or has a `version` other than 1
- **THEN** the refresh exits 1 naming the file and leaves the queue untouched

#### Scenario: No new dependency or paid call

- **WHEN** `package.json` and the imports of `scripts/lib/reference-seeds.mjs` are read after the change
- **THEN** the dependencies are unchanged and the module imports only `node:` built-ins and relative modules, so parsing seeds makes no network call

#### Scenario: Empty or non-text keyword

- **WHEN** a seed entry has a `keyword` that is an empty string, only whitespace, or not a string
- **THEN** that entry is not a seed and is returned as rejected with the reason «palabra clave vacía», while the other posts of the file still enter as seeds

#### Scenario: Rejected post without a title

- **WHEN** the weekly refresh lists a rejected post that has no title (or a title that is not a non-empty string)
- **THEN** its row in «Semillas de blogs de referencia» has an empty title cell, its URL (or «sin dirección») and its «descartada:» status

#### Scenario: Only a leading www is ignored

- **WHEN** a seed entry for `danillamazares` (index `https://danillamazares.com/blog/`) has the URL `https://www.danillamazares.com/x/`, and another has `https://blog.danillamazares.com/x/`
- **THEN** the `www.` post enters as a seed, and the other subdomain post is rejected as «dirección de otro sitio»
