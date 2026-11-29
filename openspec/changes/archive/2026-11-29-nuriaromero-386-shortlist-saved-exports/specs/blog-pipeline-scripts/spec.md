## MODIFIED Requirements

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

## ADDED Requirements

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
