# blog-pipeline-scripts Specification

## Purpose

Provide four deterministic, dependency-free scripts for the mechanical steps of the blog content pipeline (topic shortlist from keyword exports, outline lint, post frontmatter scaffold that always emits `draft: true`, and body word count against the outline target), so those steps cost no model work and behave the same on every run.

## Requirements

### Requirement: The shortlist reads only known export shapes

`scripts/blog-shortlist.mjs` SHALL read saved JSON exports in the normalized keyword-data format, the DataForSEO API envelope, a bare DataForSEO Labs result (`items[]`), a condensed per-call DataForSEO export (`endpoint` with `returned[]` or `paa.questions[]`) or a Search Console response. Any other shape SHALL fail with a non-zero exit naming the file. The script SHALL NOT call any API or write files.

#### Scenario: Unknown export shape

- **WHEN** an input file is JSON of no recognised shape
- **THEN** the script exits non-zero naming the file and prints no candidates

#### Scenario: Condensed SERP export as saved

- **WHEN** the input is a copy of a condensed SERP export (`endpoint: "serp_organic_live_advanced"`, `paa.questions` with "¿Qué es un servicio SEO?") inside a folder named `2026-11-15-NRD-97`, and no `--date`
- **THEN** "¿Qué es un servicio SEO?" is a candidate of kind `paa` with source `dataforseo:serp_organic_live_advanced` dated 2026-11-15

#### Scenario: Condensed overview export as saved

- **WHEN** the input is a condensed `dataforseo_labs_google_keyword_overview` export whose `returned` holds `{ "keyword": "automatización de procesos con ia", "search_volume": 260, "intent": "informational" }`
- **THEN** the item is read with volume 260 and intent `informational`

#### Scenario: Labs Keyword Ideas and Related Keywords results

- **WHEN** the inputs are a bare Keyword Ideas result (`items[].keyword`, `keyword_info.search_volume`) and a Related Keywords result (`items[].keyword_data.keyword`, `keyword_data.keyword_info.search_volume`)
- **THEN** every item of both is read with its keyword, volume, difficulty and intent

### Requirement: Shortlist candidates are real questions with dated sources

A question-shaped topic (a People Also Ask question, a client question, or a keyword or query starting with a Spanish interrogative) SHALL always be a candidate; other keywords SHALL be candidates only as the informational admission rule allows. Same-question candidates SHALL be merged, keeping the highest volume and every source. Each candidate MUST carry its question, keyword, volume and difficulty when known, pillar and target when it fits one, and at least one dated source.

#### Scenario: Candidates from mixed exports

- **WHEN** the shortlist runs on a normalized export with "¿Cuánto cuesta una tienda online?" (volume 90) and a DataForSEO SERP response whose People Also Ask holds "¿Qué es el SEO local?"
- **THEN** both appear as candidates, each with its question, pillar, target page and a source naming the export and its date, the fitting higher-volume one first

#### Scenario: Non-question keyword

- **WHEN** an export holds the keyword "tienda online sevilla" with intent `commercial` and volume 500
- **THEN** it is not a candidate and the output lists it under "Fuera por intención" with the reason "Intención comercial (no informativa)"

#### Scenario: Duplicate across exports

- **WHEN** two exports hold "¿Cuánto cuesta una tienda online?" with volumes 90 and 110
- **THEN** one candidate is printed with volume 110 and both sources

### Requirement: Shortlist order is deterministic

Candidates SHALL be ordered by pillar fit, then volume (unknown last), then difficulty (unknown last), then question text; grouped candidates SHALL take the position of their primary, and the same inputs SHALL always produce byte-identical output. `--json` SHALL keep the keys `candidates`, `dropped` and `skipped.notQuestion` with their current meaning and SHALL add `candidates[].variants` and `skipped.excluded`.

#### Scenario: Deterministic order

- **WHEN** the shortlist runs twice on the same inputs
- **THEN** both outputs are identical

#### Scenario: JSON keys kept

- **WHEN** the CLI runs with `--json`
- **THEN** the output has `candidates`, `dropped`, `skipped.notQuestion` (a number) and `skipped.excluded` (a list of keyword and reason), and every candidate has a `variants` list

### Requirement: Topics are classified into content pillars

`classifyTopic` SHALL map a topic to the first matching rule of the ordered pillar table (`seo` with targets `/seo-para-ia/` and `/seo-local-sevilla/`, `web` with `/tienda-online-sevilla/` and `/diseno-web-sevilla/`, `ia` with `/inteligencia-artificial/`, `servicios` with `/automatizaciones/` and `/desarrollo-software-medida/`), matching whole normalized words, and SHALL return no pillar when no rule matches.

#### Scenario: GEO question

- **WHEN** the topic is "¿Cómo hago que ChatGPT recomiende mi negocio?"
- **THEN** it is classified as pillar `seo` with target `/seo-para-ia/`

#### Scenario: Unrelated question

- **WHEN** the topic is "¿Qué tiempo hace en Sevilla?"
- **THEN** it has no pillar and sorts after every fitting candidate

### Requirement: The outline lint rejects incomplete outlines

`scripts/blog-outline-lint.mjs <esquema.md>` SHALL exit non-zero and list every failure when the outline has zero or more than one H1 heading outside fenced code blocks, no `- H2: <text>` item under `## Estructura`, no positive integer `Objetivo de palabras`, no list item under `## Fuentes`, or an empty `## Respuesta directa` section. A complete outline SHALL exit zero.

#### Scenario: Valid outline

- **WHEN** the lint runs on an outline with one H1, three H2 items, `Objetivo de palabras: 900`, two sources and a direct answer
- **THEN** it exits 0

#### Scenario: Two H1

- **WHEN** the outline has two lines starting with `# `
- **THEN** it exits 1 and reports that exactly one H1 is expected

#### Scenario: No H1

- **WHEN** the outline has no H1 heading
- **THEN** it exits 1 and reports the missing H1

#### Scenario: No sources

- **WHEN** `## Fuentes` is missing or has no list item
- **THEN** it exits 1 and reports the missing sources

#### Scenario: No H2 list or word target

- **WHEN** the outline has no `- H2:` item or no valid `Objetivo de palabras`
- **THEN** it exits 1 and reports each missing element

### Requirement: The scaffold always emits draft true

`buildPostFrontmatter` SHALL return frontmatter that validates against the blog collection schema (`blogSchema` in `src/content/blog-schema.ts`), including `cover.src` pointing to `../../assets/blog/<file>` and a non-blank `cover.alt`. Its text SHALL always contain `draft: true` and never `draft: false`, and passing any `draft` value SHALL throw.

#### Scenario: Valid scaffold

- **WHEN** the scaffold is built for slug `que-es-una-ficha-de-google`, a title, a description, date 2026-11-24, tags and cover `que-es-una-ficha-de-google.jpg` with alt text
- **THEN** its data validates against `blogSchema` and its text contains `draft: true`

#### Scenario: Draft false requested

- **WHEN** the input includes `draft: false`
- **THEN** the builder throws and nothing is printed or written

### Requirement: The scaffold writes a post only on explicit request

`scripts/blog-scaffold.mjs` SHALL print the frontmatter without writing anything unless `--write` is given with an explicit `--slug`. With `--write` it SHALL create `src/content/blog/<slug>.md` under `--root` (default the current directory) and SHALL refuse when that file already exists or the cover file is missing under `src/assets/blog/`. No other pipeline script SHALL write under `src/content/blog/`.

#### Scenario: Print only

- **WHEN** the CLI runs without `--write`
- **THEN** it prints the frontmatter and creates no file

#### Scenario: Write refused over an existing post

- **WHEN** the CLI runs with `--write` for a slug whose file already exists
- **THEN** it exits 1 and the existing file is unchanged

### Requirement: The word count compares a post body with its target

`countWords` SHALL count the words of a post body excluding frontmatter, fenced code, HTML tags, link and image URLs and markdown markers, counting link text and treating accented and hyphenated words as one word. `scripts/blog-word-count.mjs <post.md>` with `--outline <esquema.md>` or `--target <n>` SHALL print the count, the target and the accepted range (target plus or minus 10 percent) and exit non-zero when the count is outside the range.

#### Scenario: Within range

- **WHEN** a post body has 812 words and the outline target is 900
- **THEN** the script reports `within` (range 810-990) and exits 0

#### Scenario: Under target

- **WHEN** a post body has 700 words and the target is 900
- **THEN** the script reports `under` and exits 1

#### Scenario: Frontmatter ignored

- **WHEN** a post has a 12-word frontmatter and a 50-word body
- **THEN** the count is 50

### Requirement: The scaffold CLI takes only the cover's file name

`scripts/blog-scaffold.mjs` SHALL accept in `--cover` only the bare file name of an image stored in `src/assets/blog/`. When the value contains `/` or `\`, the CLI SHALL exit 1 before printing or writing anything, with a message in Spanish on stderr that says it expects only the file name, names `src/assets/blog/` and gives an example. It SHALL NOT normalise a path to its file name. `--help` SHALL print the usage, including this rule, and exit 0. A bare file name SHALL behave exactly as before.

#### Scenario: Path in --cover

- **WHEN** the CLI runs with `--cover src/assets/blog/mi-tema.jpg` (with or without `--write`)
- **THEN** it exits 1, stderr contains "solo el nombre del fichero" and "src/assets/blog/", stdout is empty and no post file exists

#### Scenario: Windows-style path in --cover

- **WHEN** the CLI runs with `--cover assets\mi-tema.jpg`
- **THEN** it exits 1 with the same Spanish message

#### Scenario: Help documents the rule

- **WHEN** the CLI runs with `--help`
- **THEN** it exits 0 and stdout documents `--cover` as the file name only, inside `src/assets/blog/`

#### Scenario: Bare file name unchanged

- **WHEN** the CLI runs with `--cover mi-tema.jpg` and no `--write`
- **THEN** it exits 0 and prints the same frontmatter as `buildPostFrontmatter` for that input

### Requirement: Saved exports without data or date are handled explicitly

Related Keywords items SHALL be read from `keyword_data`. A condensed export of a failed call or of an endpoint without keyword data SHALL yield no items and a notice on stderr naming the file. The date SHALL come from the file, `--date` or a `YYYY-MM-DD-…` parent folder; with none of them the export SHALL fail naming the file.

#### Scenario: Failed call in the folder

- **WHEN** one input is a condensed export whose `status` starts with "ERROR" and has no `returned`
- **THEN** the run succeeds with the other files and stderr names the skipped file

### Requirement: Informational keywords are admitted with reasons for the rest

With `admit: "informational"`, which `scripts/blog-shortlist.mjs` uses, a keyword without question form SHALL be a candidate when its intent is `informational`, or when it has no intent and starts with an informational head word. Navigational, commercial, transactional and brand keywords SHALL NOT be candidates and each SHALL be listed with its reason. The default `admit: "question"` SHALL keep the question-only rule.

#### Scenario: Informational keyword without question form

- **WHEN** an export holds "diferencia entre seo y sem" with intent `informational` and "estrategias de marketing para restaurantes" with no intent
- **THEN** both are candidates of the CLI shortlist

#### Scenario: Brand keyword

- **WHEN** an export holds an informational keyword that contains a brand term of `BRAND_TERMS`
- **THEN** it is not a candidate and its reason names the brand term

#### Scenario: Default rule unchanged

- **WHEN** `shortlistTopics` runs without `admit` on the existing fixtures
- **THEN** its candidates and `skipped.notQuestion` equal today's values

### Requirement: A saved measurement is checked for a one-month peak

`scripts/blog-topic-demand.mjs` SHALL take the volume of the calendar or idea, the date of the measurement and the measured months, and SHALL say that the demand does not hold when the mean of the measured months without the highest one is lower than half of that volume. It SHALL print one line in Spanish with the volume, the highest month, the mean of the rest and the date. It MUST NOT call any external service.

#### Scenario: Volume that comes from a peak

- **WHEN** it runs with volume 170, date 2026-12-12 and the months 1600, 50, 50 and 70
- **THEN** it reports that the demand does not hold, with 1600, the mean 57, 170 and 2026-12-12 in the line

#### Scenario: Volume that holds

- **WHEN** the mean of the months without the highest one is exactly half of the volume, or more
- **THEN** it reports that the demand holds

#### Scenario: No monthly data

- **WHEN** there is no volume, or there are fewer than two measured months
- **THEN** it reports that there are no monthly data to check, which is neither of the other two results
