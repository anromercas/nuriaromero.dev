## Why

Story [NRD-390](https://nuriaromerodev.atlassian.net/browse/NRD-390) (split from NRD-386, point 5). The blog idea queue (`seo/contenido/ideas.json`, NRD-350) is fed only by keyword exports. The owner wants step 0 to also take topics from trusted SEO blogs, starting with danillamazares.com/blog, adapting their long-tail topics to Seville, without ever proposing an idea whose demand was not measured ("Truth over persuasion") and without copying anyone's text.

## What Changes

- New versioned, owner-editable list `seo/contenido/referencias.json` (`version` 1, `blogs[]` with `id`, `name`, `url`, `added`), first entry `danillamazares` -> `https://danillamazares.com/blog/`.
- New seed file format, saved by the scheduled SEO run (untracked) at `.claude/state/seo/referencias/<date>-<blogId>.json`: `{ version: 1, blog, date, posts: [{ title, url, keyword? }] }`. Only title, URL and an optional adapted keyword are allowed; every URL must belong to a listed blog.
- New pure module `scripts/lib/reference-seeds.mjs`: validates both files and matches each seed's keyword with the keyword exports of the same run.
- `scripts/blog-ideas-refresh.mjs --seeds <file>` (repeatable): a seed whose keyword has a real measured volume in an export of the run becomes a normal candidate carrying `reference: { url, date }`, and then passes every existing rule (owned intents of ADR 0012, published posts, queued ideas of any status, pillar fit). A seed without measured volume is never added: it is printed as "pendiente de medir". A seed covered by another page's keyword is printed as discarded with its reason.
- The idea queue accepts an optional `reference` field on an idea; a queue without it serialises byte-identically.
- The skill (step 0), `seo/contenido/README.md` and the SEO brief's weekly refresh (`.claude/harness/seo.md`) explain how a reference blog is added and how its titles are saved within the fetch budget.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `blog-idea-queue`: reference blogs as a measured-only source of topic seeds; optional `reference` on queued ideas.
- `blog-pipeline-skill`: step 0 explains the reference blogs.

## Impact

- Files: `seo/contenido/referencias.json` (new), `scripts/lib/reference-seeds.mjs` (new), `scripts/lib/idea-queue.mjs`, `scripts/lib/topic-shortlist.mjs` (export `questionOf` only), `scripts/blog-ideas-refresh.mjs`, `tests/reference-seeds.test.js` (new), `tests/blog-ideas-refresh.test.js`, fixtures under `tests/fixtures/blog-pipeline/references/` (new), `.claude/skills/blog-pipeline/SKILL.md` (step 0), `seo/contenido/README.md`, `.claude/harness/seo.md`, `tests/blog-pipeline-skill.test.js`.
- Persisted format: `ideas.json` gains one optional field; existing entries and their serialisation do not change.
- Network: no new external service; the SEO run reads one public blog index per listed blog per week, inside its existing `seo.fetchBudget` (40). No script fetches anything.
- **Overlaps** (merge order NRD-389 -> NRD-387 -> NRD-388 -> NRD-386 -> NRD-390; this story merges last):
  - `seo/contenido/README.md` and `SKILL.md`: NRD-386 adds "Entradas aceptadas" to the README and edits step 1; this story adds "Blogs de referencia" to the README and edits step 0. Rebase after NRD-386.
  - `scripts/blog-ideas-refresh.mjs`: NRD-386 adds the folder-date and notice wiring to the same file (task 1.1 of NRD-386); rebase after it and keep its `shortlistTopics` call at the default `admit`. `scripts/lib/topic-shortlist.mjs` is also changed by NRD-386 (`admit`, `variants`); this story only adds `export` to `questionOf`.
  - `tests/blog-ideas-refresh.test.js`, `tests/blog-pipeline-skill.test.js`: append at the end.
- Size: fits the 2 points set by the PO.
- No radical change, no dependency.

## Out of scope

- Fetching or parsing reference blogs from a script.
- Storing anything from a reference post beyond its title (report only) and URL.
- Adapting titles to Seville automatically: the adapted `keyword` is a judgement the SEO run writes into the seed file.
