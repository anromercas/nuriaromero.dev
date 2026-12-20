## Context

See proposal.md - Why. Today `main()` in `scripts/reflow-sweep.mjs` lists the pages (`listPages`), filters them with `args.only` by exact string (`:266`), applies `--skip-parked` (`:267-273`), starts the static server and Chrome, and for each width and page navigates and waits for `Page.loadEventFired` with the CDP client's 30 s `once` timeout (`:140-151`, `:311-314`). A timeout throws, aborts the whole run and exits 2 without naming the page. The static server answers 200 with the file or 404 with `not found` (`:58-79`); nobody reads that status. The pure helpers live in `scripts/lib/reflow-sweep.mjs` and are tested without Chrome; the script itself is tested by spawning it with fake builds and a missing `CHROME_PATH` (`tests/reflow-ci.test.js`, `tests/reflow-sweep-options.test.js`).

The shared sweep test files (`tests/reflow-sweep.test.js`, `tests/reflow-sweep-options.test.js`, `tests/reflow-ci.test.js`) hold ids of other stories until NRD-581 and NRD-580 land; this story does not edit them, so its trace never inherits those ids (AC9).

## Goals / Non-Goals

**Goals:**

- Exit 2, with a named reason, whenever the sweep did not measure a page it should, without losing the rows of the pages it did measure.
- Keep every run where all pages exist and load byte-identical on stdout and stderr, with the same exit code.

**Non-Goals:**

- Retrying failed pages, or measuring pages outside the sitemap.
- Changing `check:reflow:dist`, `ci.yml` or the shared sweep test files.

## Decisions

### D1 Requested pages are matched after one normalisation

`normalizeRequested` appends `/` to a requested path that does not end in `/` and whose last segment has no `.` (`/contacto` becomes `/contacto/`; `/`, `/contacto/` and `/404.html` stay). `selectRequested(pages, only)` keeps the build's pages in sitemap order (as today) and returns the normalised requests that are not in the list as `missing`. A fuzzy match (case, double slashes) was rejected: the sitemap is the contract and the invariant is trailing-slash URLs.

### D2 The HTTP status is read once per page from the sweep's own server, before Chrome

After the server starts and before Chrome is launched, the script runs `fetch(origin + page)` (Node built-in) for every planned page and drops each page whose status is not 2xx, recording `pageFailure(...)`. Listening to CDP `Network.responseReceived` per navigation was rejected: it couples the status to every width, needs event filtering by frame and adds CDP state; the local static server answers the same status to Node and to Chrome. Doing it before Chrome also lets a run whose pages all fail exit 2 without starting Chrome, which keeps the tests Chrome-free. `/404.html` is a real file and answers 200, so it is measured (AC7).

### D3 A page that does not load is a recorded failure, not an abort

The load wait uses `LOAD_TIMEOUT_MS` (30 000, the value `once` already uses). On timeout the script records `pageFailure({ path, loaded: false, width })` and moves on to the next page; it does not push a row. `once` removes its waiter when it times out, so a late `Page.loadEventFired` cannot resolve a stale wait. A measure script exception (`measure failed on ...`) keeps today's behaviour (abort, exit 2): it is a tool bug, not a page problem.

### D4 One place decides the final exit code, 2 wins

`problemLines({ missing, failures, empty })` builds the prefixed stderr lines and `finalExit(exitCode, problems)` returns 2 when there is any problem, else the `summarize` exit code. The script prints the table and the `OVERFLOW` summary as today, then the problem lines, then sets `process.exitCode = finalExit(...)`. When no page is left to measure (after `--only`/`--skip-parked`, or after the status check), it writes the problem lines including `no page left to sweep` and exits 2 before (or without) Chrome. Throwing through `fail()` was rejected for missing pages because it would lose the rows of the pages that were measured (AC2).

### D5 The script keeps the shapes the shared tests read

`tests/reflow-ci.test.js` reads `scripts/reflow-sweep.mjs` with regexes (`if (args.skipParked)` followed by `skipParkedPages(`, `chromeArgs(profile, process.env)`, `${isOffender.toString()}`, `overflowSummary(` with `process.stderr.write`), and `tests/reflow-sweep-options.test.js` checks the imports and the measure wiring. The new flow keeps those statements as they are and adds the selection before them and the status check after `serve`, so no shared test file needs an edit.

**Files** (all layer `app`):

- modify `scripts/lib/reflow-sweep.mjs`: add `LOAD_TIMEOUT_MS`, `normalizeRequested`, `selectRequested`, `pageFailure`, `problemLines`, `finalExit`.
- modify `scripts/reflow-sweep.mjs`: `main()` flow (selection, empty-run exit, status check, per-page load timeout, final exit), `cdp().once` drops its waiter on timeout, header comment lists the exit codes.
- create `tests/nrd-590-reflow-sweep-empty.test.js`: the only test file holding this story's ids.

**Interfaces:**

```js
// scripts/lib/reflow-sweep.mjs
export const LOAD_TIMEOUT_MS = 30000;
export function normalizeRequested(path: string): string;
export function selectRequested(pages: string[], only: string[]): { pages: string[]; missing: string[] };
// status outside 200-299 -> "<path> answered HTTP <status>"
// loaded === false      -> "<path> did not load within 30 s at <width> px"
// otherwise             -> null
export function pageFailure(r: { path: string; status?: number; loaded?: boolean; width?: number }): string | null;
// missing -> "reflow-sweep: <p> is not in the build sitemap"; failures -> "reflow-sweep: <f>";
// empty   -> "reflow-sweep: no page left to sweep" (last)
export function problemLines(r: { missing?: string[]; failures?: string[]; empty?: boolean }): string[];
export function finalExit(exitCode: 0 | 1, problems: string[]): 0 | 1 | 2;
```

`main()` order: parse; `fontPlan`; build check; `listPages`; `if (args.only.length)` `selectRequested`; `if (args.skipParked)` as today; if no page: write `problemLines({ missing, empty: true })`, exit 2; `serve`; status check with `fetch` (drop failing pages); if none left: write `problemLines({ missing, failures, empty: true })`, exit 2 (close the server in `finally`); Chrome and the measuring loop with the per-page load timeout; `summarize`; print table; `overflowSummary` lines; `problemLines({ missing, failures })`; `process.exitCode = finalExit(exitCode, problems)`.

**Data:** none (no schema, storage or settings change; no migration).

**Test plan (TDD order)** - all in `tests/nrd-590-reflow-sweep-empty.test.js`; fake builds in `mktemp -d` (`mkdtempSync(path.join(tmpdir(), ...))`, removed in `finally`), the script spawned with `CHROME_PATH=/nonexistent` as `tests/reflow-ci.test.js` does (`sweepWith`, `fakeBuild` pattern; copy the pattern, do not import from that file):

Task 1.1 (pure helpers, RED first):

1. `NRD-590 AC1 SCreflow-sweep-9`: `selectRequested(["/", "/contacto/"], ["/nope/"])` gives `{ pages: [], missing: ["/nope/"] }` and `problemLines({ missing, empty: true })` is the missing line then `reflow-sweep: no page left to sweep`.
2. `NRD-590 AC2 SCreflow-sweep-10 SCreflow-sweep-2`: `selectRequested` keeps present pages in sitemap order next to a missing one, and `finalExit(1, [line])` is 2.
3. `NRD-590 AC3 SCreflow-sweep-11`: `skipParkedPages` of a parked-only selection leaves `[]` and `problemLines({ empty: true })` says no page left.
4. `NRD-590 AC6 SCreflow-sweep-13`: `normalizeRequested` maps `/contacto` to `/contacto/` and keeps `/`, `/contacto/`, `/404.html`.
5. `NRD-590 AC4 SCreflow-sweep-12`: `pageFailure` names 404 and 500 with `answered HTTP <n>`, a load timeout with `did not load within 30 s at 320 px`, and is `null` for 200 and 204.
6. `NRD-590 AC5 SCreflow-sweep-15 SCreflow-sweep-2`: `finalExit(0, [])` is 0 and `finalExit(1, [])` is 1.
7. `NRD-590 AC7 SCreflow-sweep-14`: `pageFailure({ path: "/404.html", status: 200 })` is `null`.

Task 1.2 (wiring, RED first):

8. `NRD-590 AC1 SCreflow-sweep-9`: `--only /nope/` on a fake build exits 2, stdout empty, stderr holds both lines and no `cannot start Chrome`.
9. `NRD-590 AC3 SCreflow-sweep-11`: `--skip-parked --only /web-para-clinicas-sevilla/` on a fake build naming that page exits 2 with the skipped line and no page left, without Chrome.
10. `NRD-590 AC4 SCreflow-sweep-12 SCci-verify-1`: a fake build whose sitemap names `/gone/` with no file (and no `/404.html`) exits 2 with `reflow-sweep: /gone/ answered HTTP 404` and no page left, without Chrome.
11. `NRD-590 AC7 SCreflow-sweep-14 SCreflow-sweep-7`: a fake build with `index.html`, `404.html` and a sitemap naming `/` passes the status check and stops at Chrome start-up: exit 2, `cannot start Chrome at /nonexistent`, no `answered HTTP` line.
12. `NRD-590 AC6 SCreflow-sweep-13`: `--only /contacto` on a fake build naming `/contacto/` gives no missing line and the same stderr as `--only /contacto/`.
13. `NRD-590 SCci-verify-2`: the arguments of every sweep pass of `check:reflow:dist` (read from `package.json`, split on `&&`, no filter on their flags; each pass carries `--skip-parked`) on a fake build naming only parked pages, without `404.html`, exit 2 with `no page left to sweep`.
14. `NRD-590 AC5 SCreflow-sweep-15 SCreflow-sweep-1 SCreflow-sweep-5`: `formatTable(summarize(rows).rows)` of fitting and overflowing rows prints the same lines as before (literal expected strings) and the JSON keys are unchanged.
15. `NRD-590 SCreflow-sweep-3`: `listPages` of a fake build still returns sitemap pages plus `/404.html`.
16. `NRD-590 SCreflow-sweep-4`: `scripts/reflow-sweep.mjs` and `scripts/lib/reflow-sweep.mjs` import only `node:` and relative modules and `package.json` has no browser driver.
17. `NRD-590 SCreflow-sweep-6`: `isOffender` ignores a `hidden` box and a zero-width box past the edge.
18. `NRD-590 SCreflow-sweep-8`: `chromeArgs` adds `--no-sandbox` only with `CI=true`.
19. `NRD-590 AC2`: the script source writes `problemLines(` after `overflowSummary(` and sets `process.exitCode` through `finalExit(`.
20. `NRD-590 AC4`: the script source waits for the load with `LOAD_TIMEOUT_MS` and `once` removes its waiter in the timeout branch.
21. `NRD-590 AC8`: the `reflow-sweep` and `ci-verify` deltas of this change (found under `openspec/changes/` or `openspec/changes/archive/` by the folder suffix `nuriaromero-590-reflow-sweep-empty`) say exit 2 for a missing page, a page that does not load and no page left.
22. `NRD-590 AC9`: none of the shared sweep test files (`tests/reflow-sweep.test.js`, `tests/reflow-sweep-options.test.js`, `tests/reflow-ci.test.js`, `tests/reflow-sweep-test-names.test.js`, and `tests/helpers/reflow-name-guard.js` when present) contains `NRD-590`.

**Real-browser / e2e checks** (QA, after `pnpm build`):

- `node scripts/reflow-sweep.mjs --only /nope/` exits 2 with the missing line.
- `node scripts/reflow-sweep.mjs --only /,/nope/ --widths 320` prints the rows of `/` and exits 2.
- `node scripts/reflow-sweep.mjs --only /contacto --widths 320` measures `/contacto/`.
- A copy of `dist/` with one page whose HTML loads an image from an unroutable address (`http://10.255.255.1/x.png`) names that page with `did not load within 30 s` and exits 2, while the other pages are measured.
- `pnpm check:reflow:dist` on the `develop` build exits 0 with the same output as before.

**ADRs relied on:** 0006 (node:test and TDD), 0011 (CI `verify` workflow).

## Dependencies on other sprint stories

- No dependency on unmerged code: the story edits only `scripts/` and its own test file.
- The tracker link NRD-580 blocks NRD-590 (set by the PO for the trace) stays. If the developer finds a shared sweep test file must change after all, the story waits for NRD-581 and NRD-580 to merge before touching it, so that file no longer carries other stories' ids.
- NRD-588 changes `check:reflow:dist` (adds a 150 % pass); both stories are independent: a chained command exits 2 when either pass exits 2.

## Risks / Trade-offs

- [The status check adds one local request per page] → negligible next to the Chrome navigation; the run stays inside the 5-minute CI budget.
- [A page that never loads now costs 30 s per width instead of aborting at once] → only on a broken build; the run reports every such page instead of stopping at the first (`scripts/reflow-sweep.mjs:313`).
- [Copied scenarios of the MODIFIED requirement must be claimed in this story's own file] → tests 14-18 are short regression checks; they duplicate a few assertions of the shared files on purpose, so this story's trace does not rely on files it does not own.
