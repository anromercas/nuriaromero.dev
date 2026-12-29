# Design: one rule to discard a post (NRD-777)

## Context

See proposal.md, Why. `topicOriginProblem` (`scripts/lib/blog-approval.mjs:17`) is a pure function that receives the topic, the calendar and the ideas, never the post. Only tests call it, and `verify` runs them (`.github/workflows/ci.yml:78`), so a red test is what stops a publication PR.

- Line 29 looks for the entry first: a discarded post that keeps its entry passes without reading the line.
- Line 32 accepts the line even when the calendar has no entry of that date.
- `tests/blog-approval.test.js` reads only the real topics that say `aprobado automáticamente`. The post of 2027-01-19 says `aprobado (<date>)` and has no `- Origen:`, so a discard there would go unchecked.
- `isDraft` (`scripts/lib/blog-posts.mjs:22`) already reads the draft flag strictly: anything unclear counts as published.

## Goals / Non-Goals

**Goals:** one check for every discarded topic; no change for the others; a rule NRD-621 can remove with the same files.

**Non-Goals:** a script that writes the line or moves dates; a new check in the approval notice or in the `publish-approved` guard.

## Decisions

### D1 The caller passes the source of the post

`topicOriginProblem` gets a new field `post`: the text of `src/content/blog/<slug>.md`, or `null` when the file does not exist. The function stays pure, and the samples of AC5 do not depend on the real post. When the topic has the line and `post` is `undefined`, the check fails, so a caller that forgets it cannot get a pass. Without the line, `post` is not read (AC6).

### D2 The draft rule is a separate function

`discardProblem({ tema, post })` returns a problem when the topic has the line and its post is not a draft, by `isDraft`. `topicOriginProblem` calls it before anything else, also before the missing origin. It is exported because the real topics approved by the owner have no `- Origen:`: the test runs `discardProblem` on every `tema.md` and keeps `topicOriginProblem` for the automatic ones. A legacy topic can then be discarded without inventing an origin. The line also needs a `- Slug:`; without one, nothing links the topic to its post.

### D3 Date rules for a topic of the calendar

After the existing "calendar is approved" check, a topic with the line takes its own path and never the entry lookup. With `<d>` as the value of the line, in this order:

1. `<d>` is not the date of `- Origen:`: problem naming both. Existing rule, now also applied when the post keeps its entry.
2. The calendar has no entry of `<d>`: problem naming it (AC1).
3. The entry of `<d>` has this slug and is not «sin tema»: problem naming it (AC7).
4. The entry is neither «sin tema» nor has a slug: problem naming it. A post that takes a slot already has its approvals, so it has a slug; an entry without one is the discarded post with its slug deleted.
5. Otherwise, no problem (AC2).

An empty value counts as the line being present and fails at 1.

### D4 The skill and the specification share the sentences

`SKILL.md` gets a last section, `## If the owner discards a post`, after the revise mode: placed inside step 5 or the revise mode, it would fall in the slices their tests read. The test looks for the same fragments in that section and in the two requirements about it, read with `requirementText` (`tests/helpers/spec-requirement.mjs`), which finds them in this change now and in the living spec after the archive.

The template `templates/tema.md` does not get the line: a placeholder would read as a discard.

### D5 Files, interfaces, data and tests

**Files** (all layer `app`; `.claude/skills/**` and `seo/contenido/README.md` are shared paths routed to it):

| Task | Action | Path |
| --- | --- | --- |
| 1.1 | modify | `scripts/lib/blog-approval.mjs` (`discardProblem`, `topicOriginProblem`) |
| 1.1 | modify | `tests/blog-approval.test.js`, `tests/whatsapp-automation-post-intent.test.js` (lines 886 to 927) |
| 1.2 | modify | `tests/chatgpt-guide-post-intent.test.js` (line 781, and a new test) |
| 1.3 | modify | `.claude/skills/blog-pipeline/SKILL.md`, `tests/blog-pipeline-skill.test.js` |
| 1.3 | modify | `seo/contenido/README.md` ("Aprobación única del post"), `docs/adr/0024-single-owner-approval-per-post.md` (`SKILL.md` row of "What NRD-621 removes": add `- Descartado:`) |

`seo/contenido/calendario.md` does not change: its section «Si un post se cae» already has the date rule, and the skill points to it.

**Interfaces:**

```js
/** @returns {string | null} problem of a topic marked as discarded; null without the line */
export function discardProblem({ tema, post }) {}

/** post: source of src/content/blog/<slug>.md, or null when it does not exist */
export function topicOriginProblem({ tema, calendar, ideas, post }) {}
```

**Text of the new skill section** (the wording may be polished, the fragments of test plan 5 may not):

> If the owner discards a post before it is published, record it in one small PR into `develop`, and close the publication PR without merging if there is one:
>
> 1. Add the line `- Descartado: <YYYY-MM-DD>` to `tema.md`. For a topic of the calendar it carries the date of its `- Origen:`; for any other topic, the day the owner discards it. `- Origen:` and `- Estado:` do not change.
> 2. Apply «Si un post se cae» of `seo/contenido/calendario.md`: the next post that already has its approvals takes that calendar date, or the date reads «sin tema», and the other dates do not move.
> 3. The post that takes the date, if it comes from the calendar, changes the date of its own `- Origen:` to the new one. Its old date follows the same rule.
> 4. The discarded post stays `draft: true` or is never written. `tests/blog-approval.test.js` fails if a discarded post is not a draft, or if its calendar date is still its own.
>
> A discarded revision does not carry the line, because its post is still published.

Step 1, point 5 keeps "discards the topic, do not write the post" and adds a pointer to this section.

**Data:** none. No real topic has the line today, so none changes its result.

**Test plan (TDD order):**

1. 1.1, `tests/blog-approval.test.js`, RED first, with sample posts (`---\ndraft: true\n---\n`, the same without the draft line, and `null`):
   - `AC1 SCblog-pipeline-skill-3`: calendar without the date; also a line with another date, and an empty one.
   - `AC2 SCblog-pipeline-skill-4`: «sin tema» and another post, each with a draft and with `null`. It replaces the sample test of line 47 and keeps its assertions; an entry without slug that is not «sin tema» fails (D3.4).
   - `AC3 SCblog-pipeline-skill-5`: published post with a calendar, idea, story and missing origin, and with `Estado` `pendiente`, `aprobado (<date>)` and automatic; `post` left out; no `- Slug:`.
   - `AC7 SCblog-pipeline-skill-6`: the entry still has the slug.
   - `AC6 SCblog-pipeline-skill-11`: topics without the line, valid and not valid, give the same result with `post` left out, draft, published and `null`. The existing tests stay unchanged and pass.
2. 1.1, same file, real topics: `AC3 SCblog-pipeline-skill-5` runs `discardProblem` on every `tema.md`, and requires the slug of a topic with the line to be the name of its folder. The existing real-topic test passes `post`.
3. 1.1, `tests/whatsapp-automation-post-intent.test.js`: the two AC11 tests pass `post`: the real source in the first, a draft sample in the second. The second removes any `- Descartado:` line from the real topic before building its samples; otherwise a real discard would turn it red.
4. 1.2, `tests/chatgpt-guide-post-intent.test.js`: `AC5 SCblog-pipeline-skill-7`, same shape as the WhatsApp sample test, with 2027-02-02 and a draft sample, and with the line removed first. In the test of line 781 a real discarded draft must have `- Descartado: 2027-02-02` and pass `topicOriginProblem`. The new test is green as soon as it is written, because 1.1 has the rule: check that it goes red when the line is left out of the sample.
5. 1.3, `tests/blog-pipeline-skill.test.js`, RED: `AC4 SCblog-pipeline-skill-1 SCblog-pipeline-skill-2`. The skill section contains every fragment below, and so do the two requirements together ("A discarded post is recorded in its topic", "The calendar date of a discarded post is given up"):
   - `` `- Descartado: <YYYY-MM-DD>` ``
   - `` the date of its `- Origen:` ``
   - `the day the owner discards it`
   - `the next post that already has its approvals takes that calendar date, or the date reads «sin tema», and the other dates do not move`
   - `` changes the date of its own `- Origen:` to the new one ``
   - `` stays `draft: true` or is never written ``
   - `A discarded revision does not carry the line`

   In the skill, step 1 also points to the section.

**Real-browser / e2e checks:** none, no page changes. QA reads the skill section and the living requirements side by side (AC4), and checks AC3 by adding the line to the topic of a published post in a scratch copy and running `tests/blog-approval.test.js`.

**ADRs relied on:** 0020, 0021, 0024 (its removal table gets the new line). No new ADR: the rule is provisional under 0024.

## Risks / Trade-offs

- [Merge order with PR 368] This story is merged before the owner gets the notice of PR 368, because a later change to that branch voids her approval (ADR 0024). Then `develop` goes into PR 368, and there the scenario "Draft without a date" and D11 of the archived design are corrected. No file is shared with that PR. If this story is late, the notice does not wait.
- [The post that fills a slot] Some tests fix the origin date and `pubDate` of a post (for example `demandProblems` in the ChatGPT test). Moving it means updating them in the same PR → they fail and name the date.
- [The check lives in tests, not in the guard] → `verify` runs them on every PR, and publishing still needs `publish-approved`.
