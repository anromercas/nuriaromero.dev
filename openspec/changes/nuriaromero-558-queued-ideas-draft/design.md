## Context

`scripts/blog-ideas-refresh.mjs` reads the queue (`readIdeaQueue`), the posts (`readPosts`, each `{ slug, title, draft, source }`, `scripts/lib/blog-posts.mjs:44-63`), merges new candidates with `mergeIdeas` (`scripts/lib/idea-queue.mjs:153-193`, which runs `dedupeCandidates` on new candidates only), writes the queue unless `--dry-run`, and prints the four proposals from `pickProposals(result.queue.ideas, TOP)` (`blog-ideas-refresh.mjs:161-191`). `pickProposals` takes every `propuesta` idea (`idea-queue.mjs:197-219`). So a `propuesta` idea queued before its draft existed keeps being proposed.

Coverage rules already exist in `scripts/lib/topic-dedup.mjs`: `coveredBy` (token containment, `:26-30`), the private `covers(candidate, text)` over question and keyword (`:32-34`), the published-before-draft order in `firstReason` (`:48-59`) and `describeReason` (`:70-78`), which gives «Ya respondida por el post publicado /blog/<slug>/» and «Ya tiene un borrador en <source>».

## Goals / Non-Goals

**Goals:** hide covered `propuesta` ideas from the proposals on every run, list them with their reason, explain a short list, store nothing.

**Non-Goals:** changing stored statuses or the queue format; other reasons (owned intents, settled ideas); `blog-shortlist.mjs`.

## Decisions

### D1 One pure function next to the existing coverage rules

`topic-dedup.mjs` exports `coveredProposals(ideas, posts)`: for each idea with `status === "propuesta"`, the first clearly published post (`!post.draft`) whose title covers it gives `{ kind: "published-post", ref: "/blog/<slug>/", detail: title }`, else the first draft gives `{ kind: "draft-post", ref: post.source, detail: title }`; it returns `[{ idea, reason }]` in queue order. It reuses `covers` and the reason shapes of `firstReason`, so a covered idea is described exactly like a dropped candidate, and published wins over draft as everywhere else.

### D2 Computed at report time, never stored

The refresh calls `coveredProposals(result.queue.ideas, posts)` after `mergeIdeas` and before printing, and picks from the queue minus those ids: `pickProposals(result.queue.ideas.filter((i) => !coveredIds.has(i.id)), TOP)`. `result.queue` is written unchanged, so the file keeps every idea as it was (AC4 follows: the next run recomputes from the posts present). `pickProposals` and `mergeIdeas` do not change. Ideas added in this same run are included, which is harmless: `mergeIdeas` already drops new candidates covered by a post.

### D3 Report section and short-list sentence

After the proposals table (and its existing "Solo hay N ideas con datos" line), when `covered.length > 0` the report adds `### Ideas de la cola que salen de pendientes`, a `| Pregunta | Motivo |` table with `<question> (\`<id>\`)` and `describeReason(reason)`. When `covered.length > 0` and fewer than `TOP` proposals remain, it adds the line `Quedan <n> propuestas; <k> ideas de la cola salen de pendientes porque ya las cubre un borrador o un post publicado.` (with one left: `Queda 1 propuesta; ...`; with one covered: `1 idea de la cola sale de pendientes porque ya la cubre ...`). With no covered idea the output is byte-identical to today. `blog-ideas-weekly.mjs` lowers the heading one level as for every other heading.

### D4 Tests in a new file

New cases go to `tests/queued-ideas-covered.test.js` (unit tests of `coveredProposals` plus spawned refresh runs on a scratch queue and posts folder, like `tests/blog-ideas-refresh.test.js`). `tests/blog-ideas-refresh.test.js` is not edited unless an existing case breaks: it carries ids of NRD-538 (`AC5, SCblog-topic-dedup-3`, `:223`) that the trace of this story would otherwise count as its own.

## Files

- `scripts/lib/topic-dedup.mjs` (app): `coveredProposals`.
- `scripts/blog-ideas-refresh.mjs` (app): compute covered ideas, exclude them from `pickProposals`, print the section and the sentence (D3).
- `tests/queued-ideas-covered.test.js` (app, new).

## Interfaces

```js
// scripts/lib/topic-dedup.mjs
export function coveredProposals(
  ideas: Array<{ id, question, keyword, status }>,
  posts: Array<{ slug, title, draft, source }>,
): Array<{ idea, reason: { kind: "published-post" | "draft-post", ref: string, detail: string } }>
```

## Data

None: the queue file, its format and every stored status are unchanged; the section is derived on each run.

## Test plan (TDD order)

All RED first in `tests/queued-ideas-covered.test.js`:

1. Unit, `coveredProposals`:
   - AC1, SCblog-topic-dedup-5: a `propuesta` idea «¿Cómo elegir un hosting para mi web?» and a draft titled «Cómo elegir hosting para una web pequeña» (`source: "src/content/blog/borrador.md"`) give one `draft-post` reason with that source.
   - AC2, SCblog-topic-dedup-6: an idea no post covers gives nothing.
   - AC3, SCblog-topic-dedup-7: the same covered idea with status `aprobada`, `rechazada`, `en curso` or `publicada` gives nothing.
   - AC5, SCblog-topic-dedup-9: a clearly published post covering it gives `published-post` with `/blog/<slug>/`, also when a draft covers it too.
   - SCblog-topic-dedup-4: `groupNearDuplicates(dedupeCandidates(...).kept)` never keeps as a variant a member covered by a draft.
2. Spawned `node scripts/blog-ideas-refresh.mjs --date ... --queue <scratch> --posts <scratch>` (no exports needed):
   - AC1, SCblog-topic-dedup-5: stdout has `### Ideas de la cola que salen de pendientes` with the idea and «Ya tiene un borrador en » + the draft path; the proposals table does not hold the idea; the queue file still has it as `propuesta` and parses with `parseIdeaQueue`.
   - AC4, SCblog-topic-dedup-8: run with the draft, delete the draft file, run again: the idea is back in the proposals and the section is gone.
   - AC6, SCblog-topic-dedup-10: a queue with three `propuesta` ideas, two covered: stdout says «Queda 1 propuesta» (singular per D3) and «2 ideas de la cola salen de pendientes».
   - SCblog-topic-dedup-11: with no covered idea, stdout equals the output of the same run computed without the section (assert no section heading and the proposals table unchanged).
3. Implement D1-D3, then `node --test tests/*.test.js` and `pnpm build`.

## Real-browser / e2e checks

None in a browser. QA: on the story branch, `node scripts/blog-ideas-refresh.mjs --date 2026-12-14 --dry-run` against the repository queue and posts lists any queued `propuesta` idea covered by a post merged in `develop`, and the repository queue file stays unchanged (`git diff --exit-code seo/contenido/ideas.json` after a non-dry run on a scratch copy).

## ADRs

None new. Relies on ADR 0012 (keyword ownership registry) and ADR 0020 (blog content pipeline).

## Risks / Trade-offs

- [Trade-off] Token containment is deterministic, not semantic: a draft with a very different title does not hide its idea, and a broad draft title may hide two ideas. Same rule as NRD-538, so the owner sees one consistent behaviour.
- [Risk] The refresh only sees drafts already merged where it runs (`develop` checkout of the SEO run); a draft on its own branch does not hide its idea until it merges (accepted in refinement).
- [Trade-off] The covered ideas stay `propuesta` in the file, so another tool that reads the queue directly (the blog pipeline skill picks `aprobada` ideas) is unaffected but also does not see the reason.
