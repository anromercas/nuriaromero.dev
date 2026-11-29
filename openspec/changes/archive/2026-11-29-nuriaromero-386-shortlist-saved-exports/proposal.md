## Why

Story [NRD-386](https://nuriaromerodev.atlassian.net/browse/NRD-386) (points 1 and 2 of the owner's notes after running the SEO vs SEM post, NRD-383, through the blog pipeline). `scripts/blog-shortlist.mjs` rejects the DataForSEO exports the SEO runs actually save in `.claude/state/seo/raw/` (condensed per-call files such as `2026-11-15-NRD-97/call01-serp-plan-seo-sevilla.json`), so the owner converted them by hand; it silently ignores Related Keywords items (their keyword sits under `keyword_data`); it only keeps question-shaped keywords, hiding good informational topics such as «diferencia entre seo y sem»; and it proposes the same intent twice («diferencia entre seo y sem» and «que es el seo y el sem»).

## What Changes

- `normaliseKeywordData` (`scripts/lib/keyword-data.mjs`) also accepts, as saved: condensed per-call exports (`endpoint` + `returned[]` for Keyword Overview / Keyword Ideas / Related Keywords / Keyword Suggestions / Ads search volume, `endpoint` + `paa.questions[]` for SERPs), the bare Labs result (`items[]`, with `keyword_data` for Related Keywords) and Related Keywords items inside the API envelope. Condensed error calls and topic-less endpoints yield no items and a notice, not a failure. Without `--date`, the date comes from a `YYYY-MM-DD-…` folder name.
- `shortlistTopics` gets an `admit` option. `blog-shortlist.mjs` uses `admit: "informational"`: a keyword without question form is a candidate when its intent is informational, or, with no intent, when it starts with an informational head word («diferencia», «estrategias», «tipos»…). Navigational, commercial, transactional and brand keywords stay out, each with its reason in the output. The default (`"question"`) keeps today's behaviour, so `blog-ideas-refresh.mjs` and the idea queue do not change.
- New deterministic grouping in `scripts/lib/topic-dedup.mjs`: candidates whose intent core (topic tokens minus question/frame words) is the same set of at least two tokens become one candidate, the highest-volume one as primary and the others in `variants`.
- `--json` keeps `candidates`, `dropped` and `skipped.notQuestion`; it adds `candidates[].variants` and `skipped.excluded`. The markdown keeps its table header and adds "Variantes agrupadas" and "Fuera por intención" sections.
- The skill (step 1) and `seo/contenido/README.md` document the accepted inputs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `blog-pipeline-scripts`: shortlist input shapes and candidate rule.
- `blog-topic-dedup`: near-duplicate intent grouping.
- `blog-pipeline-skill`: the topic step documents the accepted exports.

## Impact

- Files: `scripts/lib/keyword-data.mjs`, `scripts/lib/topic-shortlist.mjs`, `scripts/lib/topic-intent.mjs` (new), `scripts/lib/topic-dedup.mjs`, `scripts/blog-shortlist.mjs`, fixtures under `tests/fixtures/blog-pipeline/saved/` (new), `tests/blog-shortlist.test.js`, `tests/blog-shortlist-dedup.test.js`, `.claude/skills/blog-pipeline/SKILL.md` (step 1), `seo/contenido/README.md`, `tests/blog-pipeline-skill.test.js`.
- `blog-ideas-refresh.mjs` gains the new input shapes (same parser) but keeps its candidate rule; its tests must stay green unedited.
- **Overlaps** (merge order NRD-389 -> NRD-387 -> NRD-388 -> NRD-386 -> NRD-390):
  - `seo/contenido/README.md` and `SKILL.md`: NRD-390 also edits both (step 0 and a "Blogs de referencia" section). This story edits only step 1 of the skill and a new "Entradas aceptadas" section of the README; NRD-390 rebases after it.
  - `scripts/lib/keyword-data.mjs` / `topic-shortlist.mjs`: NRD-390 calls `normaliseKeywordData` and `shortlistTopics` from `blog-ideas-refresh.mjs`; it must merge after this story and keep `admit` at its default.
  - `tests/blog-pipeline-skill.test.js`: append at the end.
- Size: fits the 3 points the PO set; no concern.
- No radical change, no dependency, no API call.

## Out of scope

- Applying the informational rule or the grouping to the weekly idea queue (`blog-ideas-refresh.mjs`); a follow-up if the owner wants it.
- Semantic similarity or any model step in grouping.
- Calling DataForSEO from the scripts.
