## Context

Story [NRD-386](https://nuriaromerodev.atlassian.net/browse/NRD-386).

- `scripts/lib/keyword-data.mjs:139-160` `normaliseKeywordData` recognises: the normalized format, the DataForSEO API envelope (`tasks[0].result[]`, `fromDataForSeo` `:68-117`) and the Search Console response. In the envelope, Labs items are read only when `it.keyword` is a string (`:98`); Related Keywords items carry the keyword at `keyword_data.keyword`, so they are silently skipped today.
- Real saved exports (main checkout, untracked): `.claude/state/seo/raw/2026-11-15-NRD-97/*.json` are **condensed per-call files** written by the SEO strategist: `{ call, endpoint, keyword?, location, language, id, status, returned?: [{ keyword, search_volume, last_updated_time, cpc, intent?, note? }], paa?: { present, questions: [string] }, ... }`. Examples: `call01-serp-plan-seo-sevilla.json` (`serp_organic_live_advanced`, `paa.questions`), `call02-overview-groupA-B.json` / `call20-overview-new-candidates.json` (`dataforseo_labs_google_keyword_overview`, `returned[]` with `intent`), `call05-ads-volume-gaps.json` (`kw_data_google_ads_search_volume`, `returned[]`, some `search_volume: null`), `call06-bulk-difficulty.json` (`values` map, no keywords to propose), `call10-…-ERROR.json` (`status: "ERROR: …"`, nothing else). No Keyword Ideas or Related Keywords call has been saved yet; their result shape is DataForSEO Labs v3 (`items[]` with `keyword`, `keyword_info.search_volume`, `keyword_properties.keyword_difficulty`, `search_intent_info.main_intent`; Related Keywords nests these under `keyword_data`). `.claude/harness/seo.md` "Weekly blog idea refresh" step 3 says responses are saved "unedited" under `.claude/state/seo/ideas/<date>/` (none saved yet), which is either the API envelope (already supported) or the MCP tool's result body (bare `items[]`).
- `scripts/lib/topic-shortlist.mjs:17-20` `isCandidate` = PAA, client question, or `isQuestion`; non-candidates are counted in `skipped.notQuestion` (a `Set` of normalized keywords).
- `scripts/lib/topic-dedup.mjs`: `topicTokens`, `STOPWORDS`, `dedupeCandidates` (owners, intents, published posts, queue). Token sets of the owner's example: «diferencia entre seo y sem» -> `diferencia entre sem seo`; «que es el seo y el sem» -> `es que sem seo`; containment fails, so `coveredBy` does not catch it.
- `scripts/blog-ideas-refresh.mjs:59-66` also calls `normaliseKeywordData` and `shortlistTopics(datasets, { limit: Infinity })`.
- Tests asserting today's output: `tests/blog-shortlist.test.js:168-175` (`skipped.notQuestion` 1), `:193-223` (3), `:235-252` (`Sin forma de pregunta: 1`), `:269-275` (`--json` `skipped.notQuestion` 1).

## Goals / Non-Goals

**Goals:** saved exports read as they are; informational non-question keywords admitted with reasons for the rest; deterministic near-duplicate grouping; `--json` backwards compatible.

**Non-Goals:** changing the weekly idea queue's candidate rule; semantic similarity; API calls.

## Decisions

**Approach.** Extend the existing adapter chain instead of a new reader: two new recognisers in `normaliseKeywordData` (condensed per-call export, bare Labs result) checked after the normalized format and the envelope, plus `keyword_data` support in the envelope's item reader. The date falls back to a `YYYY-MM-DD` prefix of the file's parent folder (both save layouts use one), passed by the CLIs as `options.folder`. Admission becomes an option of `shortlistTopics` (`admit: "question" | "informational"`, default `"question"`), so only `blog-shortlist.mjs` changes behaviour and the weekly queue stays as specified; the intent rules (head words, brand terms, reasons) live in a new small `scripts/lib/topic-intent.mjs` so `topic-shortlist.mjs` keeps its shape. Grouping runs after `dedupeCandidates` on the kept list (exclusion reasons stay per candidate) and before `--limit`, in `topic-dedup.mjs` next to `topicTokens`, which it reuses. `skipped.notQuestion` keeps its type and stays the count of non-admitted items, so consumers of `--json` keep working; `skipped.excluded` and `variants` are additive.

**Files (all layer `app`):**

| Action | Path | What |
|---|---|---|
| modify | `scripts/lib/keyword-data.mjs` | `fromCondensed`, `fromLabsResult`, `labsItem(it)` (reads `it` or `it.keyword_data`), folder-date fallback, `notice` on topic-less condensed files |
| create | `scripts/lib/topic-intent.mjs` | `INFORMATIONAL_HEADS`, `BRAND_TERMS`, `admissionOf(item, admit)`, `describeExclusion(reason)` |
| modify | `scripts/lib/topic-shortlist.mjs` | `admit` option; `skipped.excluded`; `variants: []` on every candidate |
| modify | `scripts/lib/topic-dedup.mjs` | `FRAME_WORDS`, `intentCore(text)`, `groupNearDuplicates(candidates)` |
| modify | `scripts/blog-shortlist.mjs` | pass `folder`, print notices to stderr, `admit: "informational"`, group then limit, markdown sections "Variantes agrupadas" (table `| Pregunta principal | Variantes |`, each variant `<pregunta> (<volumen>)` joined by `; `, `sin dato` for a null volume, `Ninguna` when no group) and "Fuera por intención" (table header of the candidates unchanged) |
| modify | `scripts/blog-ideas-refresh.mjs` | pass `folder` and print notices only (no rule change) |
| create | `tests/fixtures/blog-pipeline/saved/2026-11-15-NRD-97/call01-serp.json`, `call02-overview.json`, `call05-ads-volume.json`, `call06-bulk-difficulty.json`, `call10-error.json` | trimmed copies of the real condensed files (same keys and value types, fewer rows) |
| create | `tests/fixtures/blog-pipeline/saved/2026-11-29-ideas/labs-keyword-ideas.json`, `labs-related-keywords.json`, `labs-related-keywords-envelope.json` | Labs v3 result shapes (bare and enveloped), with «diferencia entre seo y sem» (590, informational), «que es el seo y el sem» (90, informational), «estrategias de marketing para restaurantes» (no intent), «tienda online sevilla» (commercial), a navigational brand keyword |
| modify | `tests/blog-shortlist.test.js`, `tests/blog-shortlist-dedup.test.js` | new tests; the `Sin forma de pregunta` CLI assertion becomes the new section text |
| modify | `.claude/skills/blog-pipeline/SKILL.md` | step 1 item 1 (shared path routed to `app`) |
| modify | `seo/contenido/README.md` | new section "Entradas aceptadas" (shared doc routed to `app`) |
| modify | `tests/blog-pipeline-skill.test.js` | step 1 and README assertions |

**Interfaces.**

```js
// scripts/lib/keyword-data.mjs
export function normaliseKeywordData(json, options = {}); // options: { date?, file?, folder? }
// returns { source, date, items, notice? }; notice set (and items []) for condensed error / topic-less endpoints
// condensed: source `dataforseo:<endpoint>`; KEYWORD_ENDPOINTS = dataforseo_labs_google_keyword_overview,
//   dataforseo_labs_google_keyword_ideas, dataforseo_labs_google_related_keywords,
//   dataforseo_labs_google_keyword_suggestions, kw_data_google_ads_search_volume; PAA_ENDPOINTS = serp_organic_live_advanced
// bare Labs result: { items: [...] } (optionally seed_keyword, datetime); source "dataforseo:labs"

// scripts/lib/topic-intent.mjs
export const INFORMATIONAL_HEADS; // ["diferencia","diferencias","tipos","ejemplos","estrategias","ideas","consejos","ventajas","beneficios","guia","pasos","errores","trucos","claves"]
export const BRAND_TERMS;         // own brand and the configured competitors: ["nuria romero","nuriaromero","gfpublicidad","gf publicidad","posiciona tu web","posicionatuwebsevilla","plux","pluxdigital"]
/** @returns {{ admitted: true } | { admitted: false, reason: { kind: "intent", intent: string } | { kind: "brand", term: string } | { kind: "no-signal" } }} */
export function admissionOf(item, admit);   // admit "question": today's isCandidate; "informational": brand check, then question/PAA/client, then intent, then head word
export function describeExclusion(reason);  // "Intención comercial (no informativa)" | "Marca: «plux»" | "Sin forma de pregunta ni intención informativa"

// scripts/lib/topic-shortlist.mjs
export function shortlistTopics(datasets, { limit, admit = "question" } = {});
// -> { candidates: [{ ...today, variants: [] }], skipped: { notQuestion: number, excluded: [{ keyword, reason }] } }  (excluded sorted by keyword, one per normalized keyword)

// scripts/lib/topic-dedup.mjs
export const FRAME_WORDS; // new Set("que es son cual cuales como diferencia diferencias entre hay significa significado definicion vs versus o".split(" "))
export function intentCore(text);              // topicTokens(text) without FRAME_WORDS, sorted
export function groupNearDuplicates(candidates); // input in shortlist order; output primaries in their order, each with variants [{ question, keyword, volume, sources }]
```

**Data.** None persisted. `ideas.json` format unchanged.

**Test plan (TDD order).**

1. Task 1.1, `tests/blog-shortlist.test.js` (RED first): condensed SERP from the `2026-11-15-NRD-97` fixture folder, no date option -> PAA items dated 2026-11-15 (scenario "Condensed SERP export as saved"); condensed overview -> volume/intent (scenario "Condensed overview"); bare Keyword Ideas and Related Keywords, plus Related Keywords inside the envelope -> all items read (scenario "Labs Keyword Ideas and Related Keywords"); condensed error and bulk-difficulty -> `items: []` with `notice` and the CLI exits 0 naming them on stderr (scenario "Failed call in the folder"); a JSON with `endpoint` but no folder date and no `--date` -> throws naming the file; existing "unknown shape" test stays (scenario "Unknown export shape").
2. Task 1.2, `tests/blog-shortlist.test.js`: `shortlistTopics(..., { admit: "informational" })` keeps «diferencia entre seo y sem» and «estrategias de marketing para restaurantes» (scenario "Informational keyword"), excludes «tienda online sevilla» with intent reason (scenario "Non-informational keyword") and the brand keyword with its term (scenario "Brand keyword"); without `admit`, every existing assertion of the file holds unchanged (scenario "Default rule unchanged"); CLI `--json` has `skipped.notQuestion` number, `skipped.excluded`, `variants` (scenario "JSON keys kept"); CLI markdown has "### Fuera por intención" with the reason (replaces the `Sin forma de pregunta: 1` assertion).
3. Task 1.3, `tests/blog-shortlist-dedup.test.js`: `groupNearDuplicates` on the owner's pair (scenario "Owner's example"), «que es el seo»/«que es el sem» apart, «como hacer seo local»/«que es el seo local» apart, a member covered by an owner keyword dropped and not a variant (scenario "Exclusions still apply first"); CLI `--limit 1` returns one group with its variant; two CLI runs byte-identical (scenario "Deterministic order"). `tests/blog-pipeline-skill.test.js`: step 1 names `.claude/state/seo/raw/` and "variantes"; README "Entradas aceptadas" names Keyword Ideas, Related Keywords and People Also Ask.
4. After each task: `node --test tests/blog-ideas-refresh.test.js tests/blog-idea-queue.test.js tests/blog-topic-dedup.test.js` green unedited. Differential check: run `node scripts/blog-ideas-refresh.mjs --dry-run --date 2026-11-29 <existing queue fixtures>` on the base commit (scratch copy) and on the branch; stdout must be identical.

**Real-browser / e2e checks.** None (scripts only). Manual smoke for QA: in the main checkout, `node scripts/blog-shortlist.mjs .claude/state/seo/raw/2026-11-15-NRD-97/*.json --limit 10` exits 0, prints candidates and names the skipped error files.

**ADRs relied on.** ADR 0012 (one owner per intent), ADR 0020 (pipeline; raw exports stay in `.claude/state/seo/`).

## Risks / Trade-offs

- The condensed format is written by an agent, not by DataForSEO; a future run could change keys. Mitigation: the recogniser keys on `endpoint` + `returned`/`paa.questions` only, unknown variations fail loudly naming the file, and the README documents the shape the SEO runs must keep.
- Keyword Ideas / Related Keywords fixtures follow the DataForSEO Labs v3 documented shape, because no such call has been saved yet; replace them with trimmed real copies when the first one is saved.
- `BRAND_TERMS` is a hand-kept list (own brand plus `seo.competitors`); a new competitor needs a line. Navigational intent from DataForSEO covers most brand queries anyway.
- Frame-word grouping can merge two genuinely different questions with the same nouns («que es seo y sem» vs «diferencia entre seo y sem» are the intended case); the owner still sees the variant listed and can pick it.

## UI spec

**No user-visible site UI changes.** Every file in the Files table is a script, a library, a test, a fixture or a doc; no page, component, layout, style or token is touched, so there is nothing to design for the site (screens, states, responsive, interactions, accessibility and GEO: n/a). The only user-facing surface is the owner-facing CLI output of `scripts/blog-shortlist.mjs`, read as Markdown in the terminal or pasted into the pipeline's `esquema.md`.

### CLI output of `blog-shortlist.mjs` (Markdown on stdout, Spanish)

- **Order of sections**: candidates table (header unchanged) -> `### Variantes agrupadas` -> `### Descartadas` (unchanged) -> `### Fuera por intención`. The candidates table is the primary information; the three sections are secondary and follow the same pattern as `### Descartadas`: blank line, heading, blank line, table or `Ninguna`.
- **Empty states**: each new section prints `Ninguna` when it has no rows, exactly like `### Descartadas`, so the owner always sees the section exists. Assumption: mirrors the existing empty state in `scripts/blog-shortlist.mjs:105-106`.
- **`### Variantes agrupadas`**: table `| Pregunta principal | Variantes |`; the variants cell lists each variant as `<pregunta> (<volumen>)`, joined by `; `, with `sin dato` for a null volume, in the order `groupNearDuplicates` returns. Confirmed by the Tech Lead (2026-11-29): these columns are the contract; the volume lets the owner judge whether a variant deserves its own post.
- **`### Fuera por intención`**: table `| Palabra clave | Motivo |`, `Motivo` being the `describeExclusion(reason)` string verbatim (`Intención comercial (no informativa)`, `Marca: «plux»`, `Sin forma de pregunta ni intención informativa`). Assumption: column labels follow the `| Pregunta | Motivo |` header of `### Descartadas`.
- **Closing line**: the current `Sin forma de pregunta: <n>` line is replaced by the new section; do not print both, so the same keyword is not reported twice. Assumption: the Test plan says that assertion "becomes the new section text".
- **Cell escaping**: reuse the existing `cell()` helper for every new cell (pipes escaped).
- **Notices on stderr**: keep the existing convention of the script (prefix `blog-shortlist: `, English, one line per file, file path first), e.g. `blog-shortlist: <file>: skipped, the call failed (<status>)` and `blog-shortlist: <file>: skipped, <endpoint> has no keywords to propose`. Assumption: exact wording is the developer's within that convention; each line must name the file and why it was skipped so the owner can tell a failed call from a non-keyword endpoint.
