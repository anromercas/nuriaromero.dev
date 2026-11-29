## Context

Story [NRD-390](https://nuriaromerodev.atlassian.net/browse/NRD-390).

- `scripts/blog-ideas-refresh.mjs` parses `--date`, `--queue`, `--posts`, `--dry-run` and export files; builds the pool with `shortlistTopics(datasets, { limit: Infinity })` and calls `mergeIdeas(queue, pool, { date, owners: keywordOwners, intents: intentMatrix, posts })`; prints "## Ideas para el blog (<date>)" and "Nuevas esta semana: N. Descartadas: M.".
- `scripts/lib/idea-queue.mjs`: `validateIdea` (required fields), `mergeIdeas` (`dedupeCandidates` with every status blocking, then `no-pillar`), `serializeQueue` (fixed `FIELD_ORDER`, unknown fields dropped), `classifyIntent`, `scoreIdea`.
- `scripts/lib/topic-dedup.mjs` `dedupeCandidates` / `describeReason` give the owned-intent, published-post and queued-idea reasons; `scripts/lib/keyword-ownership.mjs` `normaliseTerm`.
- `.claude/harness/seo.md` "Weekly blog idea refresh": budget of 6 DataForSEO calls, responses saved under `.claude/state/seo/ideas/<date>/`, then `node scripts/blog-ideas-refresh.mjs --date <today> ...`. `seo.fetchBudget` is 40 page reads per run (`.claude/harness.json`).
- `seo/contenido/ideas.json` is currently `{ "version": 1, "ideas": [] }`.
- PRD principle "Truth over persuasion": no figure without its source and date.

## Goals / Non-Goals

**Goals:** a versioned list of reference blogs; seeds with URL and date; seeds reach the queue only with measured volume and through every existing exclusion; no copied text.

**Non-Goals:** scraping from scripts; automatic adaptation to Seville; changing the scoring.

## Decisions

**Approach.** Seeds are not a new kind of candidate with its own rules; they are pointers that attach a `reference` to a measured keyword. `matchSeeds` (pure) splits seeds into `measured` (an export item of the run with the same normalised keyword and a non-null volume, intent not navigational/commercial/transactional) and `pending`. Each measured seed becomes a candidate built from its export item (question: the item's question, else the `¿Keyword?` form the shortlist already uses, exported as `questionOf` from `topic-shortlist.mjs`) with `reference`; if the pool already holds a candidate with the same normalised question, the reference is attached to it instead of adding a duplicate. The combined pool then goes through the unchanged `mergeIdeas`, which copies `reference` to the new idea. Pending seeds are passed through `dedupeCandidates` only to label them in the report (discarded with its reason, or «pendiente de medir»); they never reach the queue. The adapted Seville keyword is model judgement, so it lives in the seed file written by the SEO run, and the run measures it with the volume call it already makes (same 6-call budget). The queue's `reference` is optional and emitted only when present, so existing queues serialise byte-identically.

**Files (all layer `app`):**

| Action | Path | What |
|---|---|---|
| create | `seo/contenido/referencias.json` | `{ "version": 1, "blogs": [{ "id": "danillamazares", "name": "Dani Llamazares", "url": "https://danillamazares.com/blog/", "added": "2026-11-29" }] }` |
| create | `scripts/lib/reference-seeds.mjs` | `DEFAULT_REFERENCES_PATH`, `parseReferences`, `readReferences`, `parseSeedFile`, `matchSeeds` |
| modify | `scripts/lib/topic-shortlist.mjs` | export the existing `questionOf` (no behaviour change) |
| modify | `scripts/lib/idea-queue.mjs` | `validateIdea` accepts optional `reference`; `serializeQueue` emits it after `source` only when present; `mergeIdeas` copies `candidate.reference` |
| modify | `scripts/blog-ideas-refresh.mjs` | `--seeds <file>` (repeatable), `--references <path>`; pool + measured seeds; report section "### Semillas de blogs de referencia" only when `--seeds` is given |
| create | `tests/reference-seeds.test.js` | pure module tests |
| create | `tests/fixtures/blog-pipeline/references/referencias.json`, `seeds-ok.json`, `seeds-foreign-url.json`, `seeds-extra-field.json`, `export-seed-volume.json` | fixtures (normalized keyword-data format for the export) |
| modify | `tests/blog-ideas-refresh.test.js` | CLI tests with `--seeds` |
| modify | `.claude/skills/blog-pipeline/SKILL.md` | step 0 paragraph (shared path routed to `app`) |
| modify | `seo/contenido/README.md` | section "Blogs de referencia" (Spanish) |
| modify | `.claude/harness/seo.md` | weekly refresh: read each listed blog's index once (counts against `seo.fetchBudget`), save titles and URLs only to `.claude/state/seo/referencias/<date>-<id>.json` with an adapted Seville `keyword` per kept post, include those keywords in the run's volume call, pass `--seeds` (shared path routed to `app`) |
| modify | `tests/blog-pipeline-skill.test.js` | docs assertions |

**Interfaces.**

```js
// scripts/lib/reference-seeds.mjs
export const DEFAULT_REFERENCES_PATH = "seo/contenido/referencias.json";
export function parseReferences(json);            // -> { version: 1, blogs: [{ id, name, url, added }] }; throws "references: blog <i>: <field>: <problem>"
export async function readReferences(path);
export function parseSeedFile(json, references, file); // -> [{ blog, date, title, url, keyword }]; throws "<file>: post <i>: <problem>"
/** @returns {{ measured: { seed, candidate }[], pending: { seed }[] }} candidate has reference: { url, date } */
export function matchSeeds(seeds, datasets);

// scripts/lib/topic-shortlist.mjs
export function questionOf(item); // already exists, now exported

// CLI
// node scripts/blog-ideas-refresh.mjs --date YYYY-MM-DD [--queue ...] [--posts ...] [--references seo/contenido/referencias.json]
//   [--seeds <file>]... [--dry-run] [export.json...]
// report rows: | Título | URL | Estado |  with Estado in «añadida como <id>», «descartada: <describeReason>», «pendiente de medir»
```

**Data.** `ideas.json`: optional `reference { url, date }` per idea, emitted after `source`; no migration (no existing entry has it). New tracked file `seo/contenido/referencias.json`. Seed files are untracked runtime state under `.claude/state/seo/referencias/`.

**Test plan (TDD order).**

1. Task 1.1, `tests/reference-seeds.test.js` (RED first): repository `seo/contenido/referencias.json` validates with `danillamazares` first (scenario "Repository list validates"); `seeds-ok.json` parses with URL and date (scenario "Seed carries its source"); foreign URL and `excerpt` field fail naming file and index (scenario "Foreign URL or extra text"); `matchSeeds` puts a seed with volume 30 in `measured` with `reference`, a seed absent or with `volume: null` in `pending`, and a seed whose export intent is `commercial` in `pending`.
2. Task 1.2, `tests/blog-ideas-refresh.test.js` (RED first, temp workspace as today): `--seeds seeds-ok.json export-seed-volume.json` adds one `propuesta` with `reference` (scenario "Seed with measured volume"); a seed with no volume adds nothing and the stdout lists «pendiente de medir» (scenario "Seed without volume"); a seed with keyword «seo local sevilla» and measured volume adds nothing and is listed as discarded with the owner page (scenario "Seed on another page's keyword"); run without `--seeds` on the existing fixtures gives the same stdout and queue as on the base commit (scenario "Run without seeds unchanged"; differential check in a scratch copy of the base); `parseIdeaQueue` + `serializeQueue` of the existing `queue.json` fixture byte-identical (scenario "Queue without references unchanged"), and an entry with `reference` round-trips after `source` (scenario "Entry with a reference"). `tests/blog-pipeline-skill.test.js`: step 0, README and `.claude/harness/seo.md` name `seo/contenido/referencias.json`, the brief names `--seeds` (scenario "Docs name the list").

Fixture keywords must not be covered by `keywordOwners`/`intentMatrix` (check with `dedupeCandidates` while writing them) except the one used for the owned-intent scenario.

**Real-browser / e2e checks.** None (scripts and docs).

**Owner-account actions (executed by the orchestrator).** None: reading the public blog index is done by the scheduled SEO run inside its fetch budget.

**ADRs relied on.** ADR 0012 (keyword ownership), ADR 0020 (pipeline storage: raw inputs in `.claude/state/seo/`, tracked files in `seo/contenido/`).

## Risks / Trade-offs

- The adapted `keyword` is written by the SEO run (model judgement); the script only trusts it once an export measures it, so a bad adaptation shows up as «pendiente de medir», never as a fake proposal.
- Exact normalised-keyword matching is strict: a measured variant with different wording does not attach the reference. Acceptable; the SEO run measures the exact keyword it wrote.
- Titles appear in the run's report (untracked) but never in tracked files; the queue stores only the URL and date. Copyright exposure is limited to titles and links.
- `.claude/harness/seo.md` is a tracked `.claude/` file: the edit is limited to the weekly refresh section; no `settings.json`, `harness.json` or `permissions` change.

## UI spec

**No user-visible site UI changes.** The story adds a tracked list (`seo/contenido/referencias.json`), a library, CLI options of `scripts/blog-ideas-refresh.mjs`, an optional field in `ideas.json`, tests and docs; no page, component, layout, style or token changes, and nothing in the built site reads the new data. Nothing to design for the site (screens, states, responsive, interactions, accessibility and GEO: n/a). The user-facing surface is the Spanish Markdown report the refresh prints for the owner.

### Report section `### Semillas de blogs de referencia` (stdout, Spanish)

- **Placement**: after the ideas table and the `Solo hay ...` line, before the closing `Nuevas esta semana: N. Descartadas: M.` line, so the summary stays last. Printed only when `--seeds` is given, as the design says. Assumption: the design does not fix the position; the closing summary is the line the owner reads last today.
- **Table**: `| Título | URL | Estado |` exactly as in Interfaces, one row per seed, grouped by blog in `referencias.json` order and then in seed-file order. Assumption: deterministic order keeps two runs comparable.
- **Estado values**: exactly `añadida como <id>`, `descartada: <describeReason(...)>`, `pendiente de medir`, lowercase, no trailing period. `pendiente de medir` is a neutral state (no volume yet), not an error.
- **Empty state**: a seed file with no posts prints `Ninguna` under the heading, like `### Descartadas` in `blog-shortlist.mjs`. Assumption: same empty-state convention as the sibling script.
- **Cells**: escape pipes with the script's existing `cell()` helper; print the URL as plain text (no Markdown link), so it is copyable and the title is never rewritten.
- **Errors** (invalid references or seed file): keep the script's convention, `blog-ideas-refresh: ` prefix, English, naming file and index as in Interfaces.
