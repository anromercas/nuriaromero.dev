## MODIFIED Requirements

### Requirement: One structured idea queue

The repository SHALL hold one idea queue at `seo/contenido/ideas.json` with `version` 1 and an `ideas` array. Each idea MUST have `id`, `question`, `keyword`, `intent`, `volume` (number or null), `difficulty` (number or null), `target`, `pillar`, `score`, `source` with `name` and `date`, `status` and `added`. `status` MUST be one of `propuesta`, `aprobada`, `rechazada`, `en curso`, `publicada`. An idea MAY have `reference` with `url` and `date` (YYYY-MM-DD), and nothing else in it; an idea without `reference` SHALL serialise exactly as before.

#### Scenario: Valid queue in the repository

- **WHEN** the unit suite validates `seo/contenido/ideas.json`
- **THEN** the file parses and every entry has all fields and a known status

#### Scenario: Entry without a source

- **WHEN** an entry has no `source.date`
- **THEN** validation fails naming the entry and the field

#### Scenario: Entry with a reference

- **WHEN** an entry has `reference: { url: "https://danillamazares.com/blog/x/", date: "2026-11-30" }`
- **THEN** it validates and is written back with `reference` right after `source`

#### Scenario: Queue without references unchanged

- **WHEN** a queue whose ideas have no `reference` is parsed and serialised
- **THEN** the output is byte-identical to the serialisation before this change

## ADDED Requirements

### Requirement: Reference blogs are listed in a versioned file

`seo/contenido/referencias.json` SHALL hold `version` 1 and a `blogs` array; each blog MUST have `id` (kebab-case, unique), `name`, `url` (absolute `https://` URL ending in `/`) and `added` (YYYY-MM-DD). The first entry SHALL be `danillamazares` with `https://danillamazares.com/blog/`.

#### Scenario: Repository list validates

- **WHEN** the unit suite parses `seo/contenido/referencias.json`
- **THEN** it validates and its first blog is `danillamazares` with `https://danillamazares.com/blog/`

### Requirement: Seed files hold only titles and URLs of listed blogs

A seed file SHALL have `version` 1, `blog` (a listed id), `date` (YYYY-MM-DD) and `posts[]` whose entries hold only `title`, `url` and an optional `keyword`. Every `url` MUST start with the listed blog's `url`. Any other field, an unlisted blog or a foreign URL SHALL fail naming the file and the entry.

#### Scenario: Seed carries its source

- **WHEN** a valid seed file for `danillamazares` dated 2026-11-30 holds a post with title, URL and keyword
- **THEN** the parsed seed carries that URL and the date 2026-11-30

#### Scenario: Foreign URL or extra text

- **WHEN** a seed entry has a URL outside `https://danillamazares.com/blog/`, or an `excerpt` field
- **THEN** parsing fails naming the file and the entry index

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
