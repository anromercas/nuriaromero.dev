# blog-idea-queue Specification

## Purpose
A single, versioned blog idea queue (`seo/contenido/ideas.json`) fed weekly from real question and keyword data by a deterministic refresh script: ideas are deduplicated against owned intents and published posts, scored and spread across the service pillars, proposed four at a time for the owner to approve or reject, and used as the input of the blog-pipeline topic step.

## Requirements

### Requirement: One structured idea queue

The repository SHALL hold one idea queue at `seo/contenido/ideas.json` with `version` 1 and an `ideas` array. Each idea MUST have `id`, `question`, `keyword`, `intent`, `volume` (number or null), `difficulty` (number or null), `target`, `pillar`, `score`, `source` with `name` and `date`, `status` and `added`. `status` MUST be one of `propuesta`, `aprobada`, `rechazada`, `en curso`, `publicada`.

#### Scenario: Valid queue in the repository

- **WHEN** the unit suite validates `seo/contenido/ideas.json`
- **THEN** the file parses and every entry has all fields and a known status

#### Scenario: Entry without a source

- **WHEN** an entry has no `source.date`
- **THEN** validation fails naming the entry and the field

### Requirement: The refresh adds only new ideas

`scripts/blog-ideas-refresh.mjs` SHALL add a question-shaped candidate from the saved exports as a `propuesta` idea only when no queued idea of any status, no owned intent and no published post covers it (NRD-347 coverage rule), and only when it fits a pillar. The script SHALL NOT call any API.

#### Scenario: Duplicate idea

- **WHEN** an export holds a question already queued as `rechazada`
- **THEN** the queue does not gain a new entry for it

#### Scenario: New idea

- **WHEN** an export holds a pillar-fitting question that nothing covers
- **THEN** the queue gains one `propuesta` entry with that question, its keyword, pillar, target and dated source

### Requirement: The queue order and output are deterministic

Ideas SHALL be scored with a fixed formula over volume, difficulty, service fit and GEO citability, and the queue file SHALL be serialized in a fixed order, so two refreshes with the same inputs and date produce byte-identical files. The run date SHALL be an argument, never the clock.

#### Scenario: Repeated refresh

- **WHEN** the refresh runs twice with the same exports, queue and `--date`
- **THEN** the second run leaves the queue file byte-identical

### Requirement: Each refresh reports at least four proposals or says why not

The refresh SHALL print a section "Ideas para el blog" with the four best `propuesta` ideas, spread across pillars when possible, each with its question, pillar, volume, target page and source. When fewer than four exist it SHALL say how many there are and that no idea is invented.

#### Scenario: Enough data

- **WHEN** the queue holds six `propuesta` ideas across three pillars
- **THEN** the section lists four, at least one from each of the three pillars

#### Scenario: Not enough data

- **WHEN** the exports and queue yield two `propuesta` ideas
- **THEN** the section lists two and states that there are only two ideas with data and none is invented

### Requirement: The owner's decisions are recorded in the queue

`scripts/blog-idea-status.mjs <id> <status>` SHALL change the status of exactly that idea and SHALL fail for an unknown id or status.

#### Scenario: Approve an idea

- **WHEN** the owner approves idea `que-es-un-chatbot-clinica`
- **THEN** only that entry's status becomes `aprobada`

### Requirement: The refresh runs weekly inside the scheduled SEO run

`.claude/harness/seo.md` SHALL instruct the scheduled SEO run to refresh the queue once a week within `seo.dataforseo.maxCallsPerRun` (at most 6 calls for ideas, no paid service added) and to put the top four proposals in the run report for the owner to approve or reject.

#### Scenario: Brief instruction

- **WHEN** the brief test reads `.claude/harness/seo.md`
- **THEN** it names `scripts/blog-ideas-refresh.mjs`, the weekly cadence, the call budget and the "Ideas para el blog" section

### Requirement: The blog pipeline skill takes its topics from the queue

The `blog-pipeline` skill SHALL start with a step 0 that records the owner's decisions with `scripts/blog-idea-status.mjs`, and its topic step SHALL start from `aprobada` ideas of `seo/contenido/ideas.json`, setting the chosen idea to `en curso` and, after the owner's merge, to `publicada`.

#### Scenario: Topic from the queue

- **WHEN** the skill test reads `SKILL.md`
- **THEN** it finds step 0, `seo/contenido/ideas.json`, `scripts/blog-idea-status.mjs` and the rule that the topic step starts from `aprobada` ideas

### Requirement: An idea may carry a reference

An idea in `seo/contenido/ideas.json` MAY have `reference` with `url` and `date` (YYYY-MM-DD), and nothing else in it. When present it SHALL be serialised right after `source`; an idea without `reference` SHALL serialise exactly as before.

#### Scenario: Entry with a reference

- **WHEN** an entry has `reference: { url: "https://danillamazares.com/blog/x/", date: "2026-11-30" }`
- **THEN** it validates and is written back with `reference` right after `source`

#### Scenario: Queue without references unchanged

- **WHEN** a queue whose ideas have no `reference` is parsed and serialised
- **THEN** the output is byte-identical to the serialisation before this change

### Requirement: Reference blogs are listed in a versioned file

`seo/contenido/referencias.json` SHALL hold `version` 1 and a `blogs` array; each blog MUST have `id` (kebab-case, unique), `name`, `url` (absolute `https://` URL ending in `/`) and `added` (YYYY-MM-DD). The first entry SHALL be `danillamazares` with `https://danillamazares.com/blog/`.

#### Scenario: Repository list validates

- **WHEN** the unit suite parses `seo/contenido/referencias.json`
- **THEN** it validates and its first blog is `danillamazares` with `https://danillamazares.com/blog/`

### Requirement: Seed files hold only titles and URLs of listed blogs

A seed file SHALL have `version` 1, `blog` (a listed id), `date` (YYYY-MM-DD) and `posts[]` whose entries hold only `title`, `url` and an optional `keyword`. Every `url` MUST be an absolute `https://` URL on the listed blog's site, whatever its path. A post that breaks a post rule SHALL be skipped and reported with its reason, while the other posts still enter as seeds. A file-level problem SHALL fail naming the file.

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

### Requirement: A reference seed becomes an idea only with measured volume

`scripts/blog-ideas-refresh.mjs --seeds <file>` SHALL add a seed only when an export of the same run measures its keyword with a non-null volume and an intent that is not navigational, commercial or transactional. It SHALL then carry that export as `source` plus `reference: { url, date }` and pass the owned-intent, published-post, queued-idea and pillar rules. Other seeds SHALL be listed as pending, never added.

#### Scenario: Seed with measured volume

- **WHEN** a seed with keyword «seo para restaurantes en sevilla» runs with an export holding that keyword at volume 30 and nothing covers it
- **THEN** the queue gains one `propuesta` idea with volume 30, the export as `source` and `reference` with the seed's URL and date

#### Scenario: Seed without volume

- **WHEN** a seed's keyword is in no export of the run, or only with `volume: null`
- **THEN** the queue is unchanged and the report lists the seed under "Semillas de blogs de referencia" as «pendiente de medir»

#### Scenario: Seed on another page's keyword

- **WHEN** a seed's keyword is «seo local sevilla», owned by `/seo-local-sevilla/`, even with measured volume
- **THEN** no idea is added and the report lists the seed as discarded with the owned-intent reason

#### Scenario: Run without seeds unchanged

- **WHEN** the refresh runs without `--seeds`
- **THEN** its output and queue are identical to before this change
