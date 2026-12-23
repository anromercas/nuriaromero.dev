## MODIFIED Requirements

### Requirement: Each refresh reports at least four proposals or says why not

The refresh SHALL print a section "Ideas para el blog" with the four best `propuesta` ideas, spread across pillars when possible, each with its question, pillar, volume, target page and source. When fewer than four remain it SHALL say once how many there are and that no idea is invented, and, when queued ideas leave the pending proposals because a post covers them, SHALL add once how many leave. It SHALL use the singular for one and SHALL NOT print «Quedan 0 propuestas».

#### Scenario: Enough data

- **WHEN** the queue holds six `propuesta` ideas across three pillars
- **THEN** the section lists four, at least one from each of the three pillars

#### Scenario: Not enough data

- **WHEN** the exports and queue yield two `propuesta` ideas
- **THEN** the section lists two and states that there are only two ideas with data and none is invented

#### Scenario: One proposal left

- **WHEN** one `propuesta` idea remains and one queued idea leaves because a draft covers it
- **THEN** the report holds once «Solo hay 1 idea con datos; no se inventa ninguna.» and once «1 idea de la cola sale de pendientes porque ya la cubre un borrador o un post publicado.»

#### Scenario: No proposal left

- **WHEN** no `propuesta` idea remains and two queued ideas leave because posts cover them
- **THEN** the report holds once «Sin ideas propuestas con datos: no hay nada que aprobar y no se inventa ninguna.» and once «2 ideas de la cola salen de pendientes porque ya las cubre un borrador o un post publicado.», and neither «Quedan 0 propuestas» nor «Solo hay»

#### Scenario: Two or three proposals and no covered idea

- **WHEN** two or three `propuesta` ideas remain and none leaves
- **THEN** the report holds once «Solo hay 2 ideas con datos; no se inventa ninguna.» (or 3) and says nothing about ideas that leave

### Requirement: Seed files hold only titles and URLs of listed blogs

A seed file SHALL have `version` 1, `blog` (a listed id), `date` (YYYY-MM-DD) and `posts[]` whose entries hold only `title`, `url` and an optional `keyword`. Every `url` MUST be a clean absolute `https://` URL on the listed blog's site, whatever its path. A post that breaks a post rule SHALL be skipped and reported with its reason, while the other posts still enter as seeds. A file-level problem SHALL fail naming the file.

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

- **WHEN** a seed file names a blog that is not listed, has a `version` other than 1, has a `date` that is not YYYY-MM-DD, or has `posts` that is not an array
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

## ADDED Requirements

### Requirement: Seed addresses are clean and never expose credentials

A seed address SHALL be clean: no user, password or written port (`:443` included) and no space or line break. A post whose address is not clean SHALL be skipped and reported with its reason. The user and password of a discarded post's address SHALL never be kept or printed, whatever the reason for discarding it.

#### Scenario: Address that is not clean

- **WHEN** the weekly refresh runs with posts of the listed blog's site whose URLs carry a user (`https://ana@danillamazares.com/x/`), a user and password, a port (`:8443` or `:443`), a space or a line break
- **THEN** none enters as a seed and the report names each one as «descartada:» with its reason

#### Scenario: No credentials in a discarded row

- **WHEN** a post is discarded for any reason (no title, a disallowed field, another site, an empty keyword, an address that cannot be read) and its address holds `ana:clave@`
- **THEN** neither `ana` nor `clave` from the address appears in its row or in the rejected entry, and the row still names the rest of the address

#### Scenario: Clean address still enters

- **WHEN** a post has a clean address of the listed blog's site, with or without `www.`, under the index or not, with a query, a fragment or an `@` in its path
- **THEN** it enters as a seed exactly as before this change

#### Scenario: The strategist's brief states the address rule

- **WHEN** the brief test reads the reference blogs step of `.claude/harness/seo.md`
- **THEN** it finds that valid addresses are those of the reference blog's site, also when they do not start with the index address, with no user, password or port

### Requirement: Each reference post takes one bounded row

In «Semillas de blogs de referencia» each post, accepted or discarded, SHALL take exactly one table row. Line breaks and runs of spaces SHALL be shown as one space, and a title, address or disallowed field name longer than 200 characters SHALL show its first 200 followed by «… [recortado]».

#### Scenario: Line break in a title or an address

- **WHEN** an accepted post has a line break in its title and a discarded one has it in its title or its address
- **THEN** each takes one row of three cells and the rows of the other posts are unchanged

#### Scenario: Long texts are cut and marked

- **WHEN** a post has a title, an address or a disallowed field name of 201 characters or more
- **THEN** the report shows its first 200 characters and «… [recortado]», and a text of exactly 200 characters is shown whole without the mark
