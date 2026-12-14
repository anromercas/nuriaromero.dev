## Context

[NRD-538](https://nuriaromerodev.atlassian.net/browse/NRD-538). Three tools deduplicate blog idea candidates through `dedupeCandidates` (`scripts/lib/topic-dedup.mjs:74`): the shortlist CLI (`scripts/blog-shortlist.mjs:76`), the weekly queue update `mergeIdeas` (`scripts/lib/idea-queue.mjs:153`, run by `scripts/blog-ideas-refresh.mjs:112`) and the reference seed check (`scripts/blog-ideas-refresh.mjs:114`). All three receive posts from `readPosts` (`scripts/lib/blog-posts.mjs:39`), whose `draft` flag is the strict `isDraft` (only an exact single `draft: true` is a draft). `firstReason` (`scripts/lib/topic-dedup.mjs:48-55`) skips drafts (`!post.draft`), so a written draft never blocks its topic. The living spec `blog-topic-dedup` states that rule on purpose ("Draft post does not block"); this change reverses it.

## Goals / Non-Goals

**Goals:**

- A draft drops a covered candidate in all three tools with reason `draft-post`, text «Ya tiene un borrador en <repo path>».
- A post whose draft state is ambiguous never produces «Ya respondida por el post publicado».
- Published-post and queued-idea reasons keep today's text and behavior.

**Non-Goals:**

- No change to the CLIs' arguments, output tables or the queue schema.
- No change to publication guards (`isDraft` callers) or to near-duplicate grouping.

## Decisions

### D1 Draft state comes from the existing lenient rule `wasDraft`

`readPosts` sets `draft: wasDraft(source)` instead of `isDraft(source)`. `wasDraft` (`scripts/lib/blog-posts.mjs:27`) already reads "no `draft` key or exactly `draft: false`" as published and every other `draft` line as draft, which is exactly AC6 and matches the content schema default (`draft: z.boolean().default(false)` in `src/content/blog-schema.ts:21`). Reusing it avoids a third expression; `isDraft` stays for the publication guard, where fail-closed means the opposite. `readPosts` has no other caller than the two dedup CLIs.

### D2 `readPosts` returns the repository-relative source path

Each post gains `source: relative(root, resolve(dir, name))` with `root` defaulting to `process.cwd()` (both CLIs run from the repository root; `scripts/blog-ideas-weekly.mjs:83` spawns the refresh with that cwd). With the default `--posts src/content/blog` the path reads `src/content/blog/<file>.md`, keeping the real extension (`.md` or `.mdx`). The repo path is the "link to the file in the repository" of AC1: the reports are read in the terminal or an editor where a repo-relative path opens the file, while a GitHub blob URL would 404 for a draft that lives only on a story branch or in the working tree.

### D3 Two passes over posts: published first, then drafts, then the queue

`firstReason` keeps owners and intents first, then loops posts with `!post.draft` (reason `published-post`, unchanged), then loops posts with `post.draft` (reason `{ kind: "draft-post", ref: post.source, detail: post.title }`), then the queue. Published first keeps AC2 identical even when a draft also covers the candidate; drafts before the queue give AC4. Because `mergeIdeas` and the seed check call the same `dedupeCandidates` with the same `posts`, AC5 needs no change in `idea-queue.mjs` or `blog-ideas-refresh.mjs`.

### D4 Spanish reason text «Ya tiene un borrador en <path>»

`describeReason` returns `Ya tiene un borrador en ${reason.ref}` for `draft-post`. The phrase contains the owner's wording «Ya tiene un borrador» and reads naturally after the seed prefix (`descartada: Ya tiene un borrador en src/content/blog/x.md`). The existing fall-through for `queued-idea` becomes an explicit branch so a new kind can never be described as a queued idea.

### D5 Fixtures: the draft fixture moves to its own topic

`tests/fixtures/blog-pipeline/dedup/posts/borrador.md` is titled "Qué es un chatbot para una clínica", the same topic the fixtures use as the free idea (AC3); with the new rule it would stop being free. The draft fixture is retitled "Cómo elegir hosting para una web pequeña" (keeps `draft: true`), `keywords.json` gains the candidate "¿Cómo elegir un hosting para mi web?" (keyword `como elegir hosting web`, kind `client-question`), and `ideas.json` gains `idea-003` with status `en curso` covering the same question, so the CLI fixture proves AC1 and AC4 at once and the CLI test drops four candidates, one per rule. No real `keywordOwners`/`intentMatrix` entry mentions hosting (checked in `src/data/seo-intents.ts`).

**Files** (layer `app` for every row):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | modify | `scripts/lib/blog-posts.mjs` | `readPosts(dir, { root })`: `source`, `draft: wasDraft(...)` |
| 1.1 | modify | `scripts/lib/topic-dedup.mjs` | `firstReason` (draft pass), `describeReason` (`draft-post`) |
| 1.1 | modify | `tests/blog-topic-dedup.test.js` | readPosts shape, inverted draft test, AC4, AC6 |
| 1.1 | modify | `tests/blog-shortlist-dedup.test.js` | `describeReason` draft text, CLI four drops |
| 1.1 | modify | `tests/blog-idea-queue.test.js` | `mergeIdeas` draft drop |
| 1.1 | modify | `tests/blog-ideas-refresh.test.js` | seed and candidate covered by a draft |
| 1.1 | modify | `tests/fixtures/blog-pipeline/dedup/posts/borrador.md`, `keywords.json`, `ideas.json` | D5 |

**Interfaces.**

```js
// scripts/lib/blog-posts.mjs
/** @returns {Promise<{ slug: string, title: string, draft: boolean, source: string }[]>} sorted by slug */
export async function readPosts(dir, { root = process.cwd() } = {})

// scripts/lib/topic-dedup.mjs (reason union gains one kind)
// { kind: "draft-post", ref: string /* repo-relative source path */, detail: string /* post title */ }
export function describeReason(reason) // "draft-post" -> `Ya tiene un borrador en ${reason.ref}`
```

**Data.** None: no schema, storage or settings change. `seo/contenido/ideas.json` keeps its format; post objects are in-memory only.

**Test plan (TDD order).** All in task 1.1; write and observe RED first.

1. `tests/blog-topic-dedup.test.js`: the readPosts test expects `source` (`tests/fixtures/blog-pipeline/dedup/posts/borrador.md` relative to the repository root) and the new fixture title; a new readPosts case on a `mktemp -d` folder with `draft: "true"`, `draft: True` and two `draft` lines expects `draft: true` for each, and no `draft` key or `draft: false` expects `false` (AC6; SCblog-topic-dedup-4). Replace `tests/blog-topic-dedup.test.js:110` "draft post does not block" with "draft post drops with draft-post and its file" (AC1; SCblog-topic-dedup-1). New: a candidate covered by a draft and by a queued idea with status `en curso` drops with `draft-post` (AC4; SCblog-topic-dedup-2); a candidate covered by a published post and by a draft drops with `published-post` and `/blog/<slug>/` (AC2; SCblog-topic-dedup-6); a post object with ambiguous flag read through `readPosts` never yields `published-post` (AC6; SCblog-topic-dedup-4). The real-titles published test stays (AC2; SCblog-topic-dedup-5).
2. `tests/blog-shortlist-dedup.test.js`: `describeReason({ kind: "draft-post", ref: "src/content/blog/x.md", detail: "T" })` equals `Ya tiene un borrador en src/content/blog/x.md` (AC1). The CLI test asserts the hosting row matches `Ya tiene un borrador en tests/fixtures/blog-pipeline/dedup/posts/borrador\.md` with no `/blog/borrador/` (AC1, AC4; SCblog-topic-dedup-1, SCblog-topic-dedup-2), the published row is unchanged (AC2; SCblog-topic-dedup-5), the chatbot question stays in the table and not in "Descartadas" (AC3; SCblog-topic-dedup-7), and `--json` has four drops with kinds `draft-post`, `owned-intent`, `published-post`, `queued-idea` (SCblog-topic-dedup-8).
3. `tests/blog-idea-queue.test.js`: `mergeIdeas` with a draft post `{ slug, title, draft: true, source }` covering a pool candidate adds no idea and reports `draft-post` (AC5; SCblog-topic-dedup-3).
4. `tests/blog-ideas-refresh.test.js`: a scratch run with a draft in the posts folder, a measured export candidate and a seed (via `seedsFile`) both covered by it: the queue file gains no idea for them and the seeds table row reads `descartada: Ya tiene un borrador en ` plus the path (AC5; SCblog-topic-dedup-3).
5. GREEN: D1-D4, fixtures D5. Then `node --test tests/*.test.js` and `pnpm build`.

**Real-browser / e2e checks.** None: no page, layout or client script changes. QA runs `node scripts/blog-shortlist.mjs tests/fixtures/blog-pipeline/dedup/keywords.json --queue tests/fixtures/blog-pipeline/dedup/ideas.json --posts tests/fixtures/blog-pipeline/dedup/posts` and reads the "Descartadas" table.

**ADRs relied on.** 0006 (node:test, TDD), 0012 (keyword ownership, owner pages stay the first reason).

## Risks / Trade-offs

- [The path is relative to the process cwd] → both CLIs run from the repository root (documented usage and the weekly spawn); a run from another folder prints a `../` path, still pointing at the right file.
- [Lenient draft reading drops a topic whose post has a malformed but published flag] → acceptable by AC6: such a post fails the content schema or is fixed at review; the owner sees the file path and can correct it.
- [Ideas already stored in the queue before a draft existed stay in the queue] → out of scope; only new candidates are filtered.
