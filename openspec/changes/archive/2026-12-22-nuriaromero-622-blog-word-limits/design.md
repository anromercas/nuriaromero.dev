## Context

See proposal.md - Why. `scripts/check-seo-17.mjs` reads `dist/<route>/index.html` for every entry of `templatePages` and compares `mainWordCount(html)` with `entry.words`. `mainWordCount` replaces tags with spaces and splits on whitespace, so removing a block subtracts exactly the words of that block. Measured on a local build with five posts: 335 words, 105 own and 44 to 48 per card; from the frontmatter, the seven current posts (one a draft) give cards of 41 to 49 words.

Each card is an `<li class="post-row">` of `src/pages/blog/index.astro`, and drafts are filtered out by the collection query of that page. The last commit of that file dates `/blog/` (ADR 0017, `src/data/page-freshness.ts`), so editing it would publish a new `dateModified` with no content change.

## Goals / Non-Goals

**Goals:**

- Limits that depend on what is written, not on how many posts exist.
- A message that names the text to shorten.

**Non-Goals:**

- Changing how words are counted, or the page markup.

## Decisions

### D1 A separate `listWords` field replaces `words` on `/blog/`

The `/blog/` entry becomes `{ route: "/blog/", listWords: { min: 150, ownMax: 130, cardMax: 60, cardClass: "post-row" }, service: false }`. `words` keeps meaning "range of the total" for every other page. Keeping `words: [150, Infinity]` plus extra fields was rejected: it splits one budget over two fields and prints a meaningless range. An entry declares `words` or `listWords`, never both.

### D2 A card is an element with the existing class `post-row`

`listWordCounts` isolates each element whose class list contains `cardClass`, up to its matching closing tag, inside `<main>` and after removing `data-word-budget="exclude"` blocks. A new `data-*` attribute was rejected because the commit on `index.astro` would move the published update date (Context). The class is safe as a contract: if it is renamed, no card is found, all the text counts as own, and since `min` (150) is above `ownMax` (130) the check always fails instead of passing silently. The registry comment says so, and a test keeps `min > ownMax`.

### D3 One pure function builds the word failures

`wordBudgetFailures(html, entry)` in `scripts/lib/page-contract.mjs` returns the messages and `check-seo-17.mjs` pushes them, so the rules are tested without a build. Every broken limit is reported, not only the first. Messages, with `<route>: ` in front:

- `words`: `<n> visible words, expected <min>-<max>` (unchanged text).
- total: `<n> visible words, expected at least <min>`.
- own: `<n> own words outside <c> post cards, max <ownMax>`.
- card: `post "<slug>" card has <n> words, max <cardMax>`.

The slug comes from the first `/blog/<slug>/` link of the card, or `#<position>` when it has none.

### D4 Growth is tested with synthetic pages, drafts with the build that already exists

Eight, twelve and twenty cards are HTML strings built from the registry limits, and the real script is run in a temporary folder with a synthetic `dist/`. The draft case extends `tests/blog-drafts.test.js`, which already builds the site with a draft and a published control, so the suite gets no extra site build (ADR 0019).

### D5 ADR 0015 is amended, no new ADR

The rule "a page that lists a growing collection limits its own text and each item, not the total" extends the word budget decision, so it goes there as an amendment.

**Files** (all layer `app`; the ADR is already written with this design):

- modify `scripts/lib/page-contract.mjs`: extract `elementEnd` from `withoutWordBudgetExcluded` (same behaviour); add `listWordCounts` and `wordBudgetFailures`.
- modify `scripts/lib/template-pages.mjs`: `/blog/` entry (D1) and `listWords` in the header comment.
- modify `scripts/check-seo-17.mjs`: replace the `if (words)` block with `failures.push(...wordBudgetFailures(html, entry))`.
- create `tests/blog-word-limits.test.js`.
- modify `tests/blog-index-template.test.js`: the registration test and the built word test read `templatePages`; no 150 or 450 left.
- modify `tests/blog-drafts.test.js`: the draft fixture gets a description of more than `cardMax` words; new test on `listing`.
- not modified: `src/**`, `package.json`, `.github/workflows/ci.yml`.

**Interfaces:**

```js
// scripts/lib/page-contract.mjs
export function listWordCounts(html: string, cardClass: string):
  { total: number; own: number; cards: { slug: string; words: number }[] };
export function wordBudgetFailures(html: string, entry: {
  route: string;
  words?: [number, number];
  listWords?: { min: number; ownMax: number; cardMax: number; cardClass: string };
}): string[]; // [] when the page is inside its limits or declares none
```

**Data:** none.

**Test plan (TDD order).** Tests 1 to 10 are in `tests/blog-word-limits.test.js`. Its helper `blogPage({ own, cards })` returns a page whose `<main>` has `own` words and one `<li class="post-row">` per card with a `/blog/<slug>/` link.

Task 1.1 (tests pass their own `listWords` object):

1. `NRD-622 AC2`: `listWordCounts` returns total, own and cards, with `own + sum(cards) === total`; it ignores `data-word-budget="exclude"` blocks, cards outside `<main>` and classes that only contain the name (`post-rows`), and closes a card with a nested `<li>` at the right tag.
2. `NRD-622 AC2 SCblog-index-2`: own words at the maximum pass; one more fails with the count and the maximum.
3. `NRD-622 AC3 SCblog-index-3`: a card at the maximum passes; one more fails with the slug, count and maximum; two long cards give two messages.
4. `NRD-622 AC7 SCblog-index-7`: a total under the minimum fails with the count and the minimum; the minimum itself passes.
5. `NRD-622 AC5 SCblog-index-5`: with `words`, the minimum and maximum pass, and one under and one over fail with today's text; with neither field the result is `[]`.
6. A page where no card is found fails on own words.

Task 1.2 (tests import `templatePages`):

7. `NRD-622 AC5 SCblog-index-5`: only `/blog/` declares `listWords`, it declares no `words`, and `min > ownMax`.
8. `NRD-622 AC1 SCblog-index-1`: with 8, 12 and 20 cards of `cardMax` words and `ownMax` own words, the `/blog/` entry gives no failure.
9. `NRD-622 AC1 AC2 AC3 AC7`: `check-seo-17.mjs` and `scripts/lib` copied to a `mkdtemp` folder with a synthetic `dist/blog/index.html`: with 20 valid cards stderr has no `/blog/:` line about words; with long own text, a long card or a short page it has the matching line and exit code 1. The other pages are missing in that `dist/`, so the exit code alone proves nothing: assert on the lines.
10. `NRD-622 AC5 SCblog-index-5`: the "stays short" requirement of the blog index spec states the registry's `min`, `ownMax` and `cardMax`. Read `openspec/specs/blog-index/spec.md`, or this change's delta while `openspec/changes/nuriaromero-622-blog-word-limits/` exists, so it passes before and after archive.
11. `tests/blog-index-template.test.js`, `NRD-622 AC1 AC6 SCblog-index-1 SCblog-index-6`: the built page gives no word failure with its registry entry and has one card per published post, in order.
12. `tests/blog-drafts.test.js`, `NRD-622 AC4 SCblog-index-4`: `listing` has a card for the published control, none for the draft, and `wordBudgetFailures` returns `[]`.

**Real-browser / e2e checks (QA):** build `develop` and the branch with the same posts; `dist/blog/index.html` has the same visible text and the same `dateModified`, and `git diff origin/develop -- src public` is empty. One screenshot of `/blog/` at 375 px and one at 1280 px against production. Then `pnpm check:seo:dist` passes.

**ADRs relied on:** 0006, 0014, 0015 (amended), 0017, 0019.

## Risks / Trade-offs

- [The class `post-row` is a style name that a redesign may rename] → the check fails at once (D2); the fix is one word in the registry.
- [A post with a long title and description fails CI when it is published] → intended (AC3); the message names the post, and current cards leave at least 11 words of margin.
- [The page grows without a limit as posts are added] → accepted by the PO in the story.
