## Context

`publishedPosts` (`scripts/lib/publish-approval.mjs:17-41`) decides the reason. It uses `wasDraft` (`scripts/lib/blog-posts.mjs:32-45`) for the merge base and `isDraft` (`:20-27`) for the head. `wasDraft` accepts a quoted key (regex at `:39`) and drops a BOM through `frontmatterOf` (`:10`). A published base with `"draft": false` is not the strict `draft: false`, so it reads as a draft and the reason comes from the head text: `flipped` when `/^draft:\s*false\s*$/m` matches, else `draft-removed`.

`tests/publish-approval.test.js` covers plain keys, ambiguous values and `revised`; no case has a quoted key or a BOM.

## Goals / Non-Goals

**Goals:** any change to these six reasons, or a guard that stops asking for the label, fails a named test.

**Non-Goals:** changing the guard, the head side or the rename case.

## Decisions

### D1 Table-driven unit tests on the public functions, in the existing file

Two tests in `tests/publish-approval.test.js`, after the test `before side treats ambiguous draft values as draft`, loop over cases and assert three things for each: `publishedPosts` returns exactly one entry with the path and reason, `checkPublishApproval` with `labels: []` returns `ok: false` with a message that names the path and `publish-approved`, and with the label returns `ok: true`. The CLI is already covered end to end and adds nothing about the reason, so no new test repository is created.

### D2 The failure is observed with temporary edits, noted in the PR

The behaviour already exists, so the tests pass at first (accepted by the PO for this story only). The developer sees them fail with edits that are never committed, one at a time, and writes the output in the PR:

1. Quoted-key support removed in `scripts/lib/blog-posts.mjs:39` (`/^draft\s*:/`): every quoted case fails with `revised`, the BOM one included.
2. BOM support removed in `:10` (`FRONTMATTER.exec(source)`): only the case "BOM with a quoted key" fails, because an unreadable base counts as published and still gives `revised`.
3. Edit 2 plus `return true` for a missing frontmatter in `wasDraft`: the two BOM cases that expect `revised` fail too. Without this edit those two would never be seen failing.

The diff of `scripts/` must be empty before the commit.

**Files** (layer `app`):

- modify `tests/publish-approval.test.js`: two tests and, if useful, a local `post(line, body, bom)` builder. The BOM is written as the escape `\uFEFF`, never as an invisible character.

**Interfaces:** none new. Used as they are: `publishedPosts(changes)`, `checkPublishApproval({ changes, labels })`, `PUBLISH_LABEL`.

**Data:** none.

**Test plan (TDD order)** in `tests/publish-approval.test.js`:

1. `NRD-577 AC1 SCpublish-approval-guard-1`: for `"draft"` and `'draft'`, base `<key>: false`; head with the quoted key and more body gives `draft-removed`; head without the key gives `draft-removed`; head with `draft: false` gives `flipped`. Six cases, each with the assertions of D1.
2. `NRD-577 AC2 SCpublish-approval-guard-2`: base and head start with a BOM; `draft: false` and no key give `revised`; a quoted key (both quotes) gives `draft-removed`. Same assertions.
3. AC3, SCpublish-approval-guard-3: the full suite, compared with the run before the change (same tests plus two). No dedicated test.

**Real-browser / e2e checks:** none, nothing published changes.

**ADRs relied on:** 0021 (guard by label), 0022 (`revised`), 0006 (node:test and TDD). No new ADR.

## Risks / Trade-offs

- [The tests pin a reason that reads oddly for the owner: `draft-removed` on a post that was already published] -> accepted by the PO; it fails closed and the spec now says it.
