## Context

See proposal.md for the motivation. Current state on `develop` (285a4f0):

- `scripts/reflow-sweep.mjs` `launchChrome` gives a deadline only to the `DevToolsActivePort` file. The tab list `fetch` and `client.ready` run later in `main()`, with no deadline and outside the retry of `startChrome` (`scripts/lib/reflow-sweep.mjs`).
- `cdp().send` never times out and never learns that the socket closed. `once("Page.loadEventFired")` is armed before `Page.navigate` is awaited, so its rejection is unhandled (Node exits 1 at once, skipping `finally`) when the navigation is not answered in 30 s.
- `Page.loadEventFired` carries no navigation id, so a late one resolves the next wait.
- Cleanup sends SIGTERM, sleeps 200 ms and calls `rm` once; an error there replaces the result of the sweep.
- Every failure line is printed after the table. Every test of these paths reads source text or calls a pure function; `CHROME_PATH` is the only way to swap Chrome.

`tests/nrd-590-reflow-sweep-empty.test.js` (AC2 and AC4 source tests), `tests/reflow-chrome-start.test.js` (last test) and the shared files `tests/reflow-ci.test.js`, `tests/reflow-sweep-options.test.js`, `tests/nrd-588-header-reflow-ci.test.js` and `tests/nrd-617-open-details.test.js` read `scripts/reflow-sweep.mjs` with regexes.

## Goals / Non-Goals

**Goals:** every wait on Chrome ends; every ending is exercised by a test that runs the sweep; the healthy run prints what it prints today.

**Non-Goals:** a general CDP client; sharing code with `tests/helpers/chrome-page.mjs`; user-facing deadline options.

## Decisions

### D1 Deadlines are an argument of an exported `run`, not an option or a variable

`scripts/reflow-sweep.mjs` exports `run(argv, deadlines = DEADLINES)` (today's `main().catch(...)`) and calls it only when it is the entry point. Tests call `run` through a small helper process with short deadlines, so exit codes and cleanup are the real ones. A CLI flag or an environment variable was rejected: both would let CI loosen a deadline without a code review, and a flag would change the help. The entry check compares `realpathSync(process.argv[1])` with `fileURLToPath(import.meta.url)`; a wrong check would make CI pass without measuring, so test 2 runs the script directly and through a symlink.

### D2 Failures are tested with a fake Chrome written in Node

`tests/helpers/fake-chrome.mjs` is a program the sweep spawns through `CHROME_PATH`. It writes `DevToolsActivePort`, serves `/json/list` and speaks the WebSocket subset the sweep uses, with `node:http` and `node:crypto` only, and misbehaves as a plan file tells it. A real Chrome cannot be made to miss a port or send a late event on demand. One test (25) runs the installed Chrome, so the fake cannot hide a wrong assumption about the protocol. NRD-587 can reuse `run-sweep.mjs` and the pattern of test 25.

### D3 Closing Chrome is one function, and deletion is retried by our own loop

`closeChrome(child, closeMs)` sends SIGTERM, waits up to `closeMs` (5 s) for `exit`, then sends SIGKILL and waits up to 2 s, destroys the stderr pipe and unrefs the child. It returns at once for a child that already exited or never spawned (`child.pid === undefined`). `finally` runs, in this order: `client?.close()`, `closeChrome`, `server.closeAllConnections()` and `close`, then the deletion; today `server.close` waits on connections a hung Chrome keeps open. `removeWithRetries` tries 5 times, 200 ms apart, on any error: `fs.rm`'s own `maxRetries` skips some codes (`EACCES`) and cannot be tested without a real busy file. It returns the last error instead of throwing, so a failed deletion is a warning and never replaces the result (AC3).

### D4 One start deadline covers port, tab list and connection

`launchChrome` computes `deadline = now + startMs` once and walks three steps (`port`, `list`, `connect`), polling every 100 ms: any error of a step (a refused connection, no `page` target yet, a socket error) is tried again until the deadline. Each `fetch` and each connection wait gets only the time that is left. `connect` includes the answers to `Page.enable` and `Page.setLifecycleEventsEnabled`, because a socket that opens and never answers is the same hung Chrome. The whole walk races with the child's `error` and `exit`, so a Chrome that dies keeps failing at the first attempt with `startupFailure`. On any failure it closes the client and the child and deletes that attempt's profile, then throws; an expired deadline throws `new ChromePortTimeout(START_FAILURES[step])`, the only error `startChrome` retries. The class keeps its name to leave `startChrome` and its tests as they are.

### D5 Every command has a deadline and a closed socket rejects everything

`send(method, params, ms)` rejects with `Chrome did not answer <method> within <s> s` when its time runs out, and at once with `Chrome closed the connection` when the socket is or becomes closed. Its timer is cleared when it settles, so no timer holds the process. Commands use `answerMs` (30 s, the only wait the story already accepts); `Page.navigate` uses `loadMs`. A navigation and its load share one `loadMs` window, as today. When the load is missing at the end of the window, the sweep sends `Page.getNavigationHistory` (answered by Chrome's browser process, so a busy page does not block it): an answer means a slow page, reported as today, and no answer means Chrome is gone (AC9). A renderer stuck in a script after its load does not answer the measure and also stops the sweep.

### D6 Any error while visiting a page stops the sweep through one path

The device metrics of a width are set inside the visit of its first page, so there is always a page and a width to name. A visit returns a row, returns the slow-page failure (the sweep goes on), or throws. Whatever it throws ends both loops: `stopFailures` builds the `stopped on` line and one `not measured at <w> px` line per width with pages left, the rows already measured are printed after the cleanup, and `finalExit` gives 2. The measure errors that abort today (`measure failed`, `header measure failed`, `pill measure failed`, `header pill not found`) take the same path with the same exit code, and now name what was left unmeasured. `Page.setFontSizes`, sent before any navigation, keeps its `cannot set the browser font size over CDP` error (exit 2), now with a deadline.

### D7 A load is matched by its navigation's `loaderId`, and failures are written through one function

`Page.navigate` returns the `loaderId` of the new document and `Page.lifecycleEvent` with `name: "load"` carries the same id, also when the same URL is loaded again; Puppeteer matches them the same way. The client keeps the ids already loaded, so an event that arrives before the navigation's answer is not lost, and `waitLoad(loaderId, ms)` ignores any other id. Counting `Page.loadEventFired` or sending `Page.stopLoading` was rejected: neither tells two navigations apart. For AC10, `report(lines)` writes the lines to stderr and adds them to `problems`, which only feeds `finalExit`; nothing is printed twice. Missing requested pages are reported right after the selection.

**Files** (all layer `app`):

- modify `scripts/lib/reflow-sweep.mjs`: add `ANSWER_TIMEOUT_MS`, `CHROME_CLOSE_WAIT_MS`, `DEADLINES`, `PROFILE_REMOVE_ATTEMPTS`, `PROFILE_REMOVE_DELAY_MS`, `START_FAILURES`, `removeWithRetries`, `stopFailures`; `pageFailure` takes `ms`; the comment of `CHROME_PORT_WAIT_MS` says it covers the three steps.
- modify `scripts/reflow-sweep.mjs`: `run`, entry check, `launchChrome`, `closeChrome` (replaces `discard`), `cdp`, the visit, `report`, `finally`, header comment.
- create `tests/helpers/fake-chrome.mjs`, `tests/helpers/run-sweep.mjs`, `tests/nrd-614-reflow-deadlines.test.js`.
- modify `tests/nrd-590-reflow-sweep-empty.test.js`: only the two source-text tests titled `NRD-590 AC2 the script prints the problem lines...` and `NRD-590 AC4 the script waits for the load...`. They pin the old order and the old wait; keep their ids and assert `finalExit(` and `DEADLINES.loadMs === LOAD_TIMEOUT_MS`. Tests 3 and 23 now cover the behaviour.
- modify `tests/reflow-chrome-start.test.js`: only the last test (source text): `deadlines.startMs` instead of `CHROME_PORT_WAIT_MS`, and `new ChromePortTimeout(` with an argument.

Keep the source shapes the other files read: `if (args.skipParked)` followed by `skipParkedPages(`, `chromeArgs(profile, process.env)`, `${isOffender.toString()}`, `overflowSummary(` followed by `process.stderr.write`, `if (args.pill) {` with `row.pillOffenders =` within 600 characters, `measureScript(plan, args.openDetails)`, `standard: plan.standardPx`, `mkdtemp(path.join(profile, "attempt-"))`, `process.exitCode = finalExit(`. No shared sweep file (`SHARED_SWEEP_TEST_FILES`) is edited.

**Interfaces:**

```js
// scripts/lib/reflow-sweep.mjs
export const ANSWER_TIMEOUT_MS = 30000;
export const CHROME_CLOSE_WAIT_MS = 5000;
export const DEADLINES = Object.freeze({
  startMs: CHROME_PORT_WAIT_MS, // 20000, whole attempt
  loadMs: LOAD_TIMEOUT_MS, // 30000, navigation answer plus load
  answerMs: ANSWER_TIMEOUT_MS,
  closeMs: CHROME_CLOSE_WAIT_MS,
});
export const PROFILE_REMOVE_ATTEMPTS = 5;
export const PROFILE_REMOVE_DELAY_MS = 200;
export const START_FAILURES = {
  port: "Chrome did not expose a debugging port",
  list: "Chrome did not list its tabs",
  connect: "Chrome did not accept the debugging connection",
};
// "<path> did not load within <ms / 1000> s at <width> px"; ms defaults to LOAD_TIMEOUT_MS
export function pageFailure({ path, status, loaded, width, ms });
// null when deleted, else the last error. remove and sleep are injected.
export async function removeWithRetries({ remove, sleep, attempts, delayMs }): Promise<Error | null>;
// at: indexes of the visit that stopped. First "stopped on <path> at <width> px: <cause>",
// then "not measured at <width> px: /a/, /b/" for each width with pages left.
export function stopFailures({ pages, widths, at: { width, page }, cause }): string[];

// scripts/reflow-sweep.mjs
export function run(argv?: string[], deadlines?: typeof DEADLINES): Promise<void>;
// inside the module
launchChrome(bin, profile, startMs) -> { child, client }
closeChrome(child, closeMs) -> Promise<void>
cdp(wsUrl) -> { ready, send(method, params, ms), waitLoad(loaderId, ms) /* true | false on timeout */, close }
```

`tests/helpers/run-sweep.mjs` is a program: it reads `SWEEP_TEST_DEADLINES` (JSON) and calls `run(process.argv.slice(2), { ...DEADLINES, ...overrides })`. Only this helper knows the variable.

`tests/helpers/fake-chrome.mjs` reads the plan file named by `FAKE_CHROME_PLAN` and appends one JSON line per start and per navigation (`pid`, profile path, sibling profile folders, time, url) to the log file named in the plan. The test writes an executable `sh` wrapper (`exec <node> <fake-chrome.mjs> "$@"`), as `tests/reflow-ci.test.js` does, so no file needs an executable bit. Plan fields:

- `starts`: per attempt `ok`, `no-port`, `no-list`, `no-connect` or `exit-after-port`, with an optional `portDelayMs`;
- `pages`: per path, one behaviour per visit (the last one repeats): `ok`, `slow` (answers, never loads), `late` (no load until the next navigation is answered, then its own load event first and the new document's load 100 ms later), `no-navigate`, `hang-after-navigate`, `exit-after-navigate`, `hang-on-measure`, `exit-on-measure`; plus `pageWidth` per width;
- `hangOnWidth`, `ignoreSigterm`, `lockProfile` (`until-closed` or `always`: a folder without write permission; for `until-closed` a detached helper restores it 300 ms after the fake is gone).

It emits both `Page.loadEventFired` and `Page.lifecycleEvent`, and until a document loads it answers the measure with the previous document's values, so test 20 fails on code that accepts the wrong event.

**Data:** none (no schema, storage or settings change; no migration). The temporary profile keeps its `reflow-sweep-` folder in the system temp directory.

**Test plan (TDD order)** - all in `tests/nrd-614-reflow-deadlines.test.js`. Fake builds and logs in `mkdtemp` folders removed in `finally`; each spawned sweep gets `TMPDIR` set to its own scratch folder, so "no profile left" is an empty listing, and a 30 s kill timeout. Default test deadlines: start 5000, load 1000, answer 1000, close 1000 ms.

Task 1.1:

1. `NRD-614 AC2 AC5 SCreflow-sweep-4`: `DEADLINES` is 20000, 30000, 30000 and 5000 and frozen; `pageFailure` says `within 30 s` by default and `within 1 s` with `ms: 1000`.
2. `NRD-614 AC5`: importing the script runs nothing; the script run directly and through a symlink with a missing `--dist` exits 2 with `build directory not found`.
3. `NRD-614 AC6 SCreflow-sweep-2 SCreflow-sweep-4`: `--only /,/slow/,/nope/ --widths 320` with `/` overflowing: the row of `/` is printed, no row of `/slow/`, stderr names `/slow/` (`did not load within 1 s at 320 px`) and `/nope/`, exit 2. Observe it fail with the line that records the slow page removed.
4. `NRD-614 AC5 SCreflow-sweep-7`: three pages that load, two widths: stdout equals a literal table, stderr is empty, exit 0; with one page wider than the window, the literal `OVERFLOW` row and summary line and exit 1.
5. `NRD-614 AC5 SCreflow-sweep-5 SCreflow-sweep-6`: `--only /contacto,/404.html` prints the rows of `/contacto/` and `/404.html`, exit 0.
6. `NRD-614 AC5 SCreflow-sweep-1 SCreflow-sweep-3`: `--only /nope/`, and `--skip-parked` with only a parked page: exact stderr, exit 2, and the fake's log does not exist.

Task 1.2:

7. `NRD-614 AC3 SCreflow-sweep-15 SCreflow-sweep-16`: `removeWithRetries` returns `null` after two failures and one success (3 calls, 2 sleeps of the delay) and the last error after 5 failures.
8. `NRD-614 AC3 SCreflow-sweep-15`: `ignoreSigterm` and `lockProfile: until-closed`: exit 0, no warning, the fake's pid is gone, no profile left.
9. `NRD-614 AC3 SCreflow-sweep-16`: `lockProfile: always` with an overflowing page: the table is printed, the warning names an existing folder, exit 1. The test restores the permission and deletes the folder. Tests 8 and 9 skip when run as root, where permissions do not apply.

Task 1.3:

10. `NRD-614 AC1 SCreflow-sweep-13`: `no-port` three times with a 300 ms start deadline: exact stderr (two retry lines and the final one), empty stdout, exit 2, three starts whose sibling list holds only their own profile, all pids gone, no profile left.
11. `NRD-614 AC2 SCreflow-sweep-14`: `no-list` with a 1200 ms port delay, then `no-connect`, then `ok`, with a 2000 ms start deadline: the retry lines name `Chrome did not list its tabs` and `Chrome did not accept the debugging connection`, the second start comes less than 3000 ms after the first (one deadline, not one per step), the rows are printed, exit 0.
12. `NRD-614 AC2 SCreflow-sweep-14`: `exit-after-port`: one start only, `cannot start Chrome at <path>: exited with code`, exit 2.
13. `NRD-614 AC1 AC2 SCreflow-sweep-13`: `CHROME_START_ATTEMPTS` is 3 and `START_FAILURES` holds the three texts of the spec.

Task 1.4:

14. `NRD-614 AC7 SCreflow-sweep-8`: `stopFailures` for a stop in the middle, on the last page of a width and on the last visit (one line only).
15. `NRD-614 AC7 SCreflow-sweep-8`: `/`, `/b/` (`no-navigate`), `/c/` at 320 and 375 px: the row of `/`, the three stderr lines of the scenario (with 1 s), no navigation after `/b/` in the log, exit 2, pid and profile gone.
16. `NRD-614 AC9 SCreflow-sweep-9`: `exit-on-measure` on `/b/` after an overflowing `/`: `stopped on /b/ at 320 px: Chrome closed the connection`, exit 2, not 1.
17. `NRD-614 AC9 SCreflow-sweep-9`: `hang-on-measure`: the line names `Runtime.evaluate`, exit 2.
18. `NRD-614 AC9 SCreflow-sweep-9`: `hang-after-navigate` and `exit-after-navigate`: the sweep stops on that page and no `did not load` line is written.
19. `NRD-614 AC9 SCreflow-sweep-9`: `hangOnWidth: 375`: the stop names the first page at 375 px.
20. `NRD-614 AC8 SCreflow-sweep-10`: `/late/` then `/b/`: `/late/` is named as slow, the row of `/b/` has its own `pageWidth`, exit 2.
21. `NRD-614 AC8 SCreflow-sweep-11`: `/late/` alone at 320 (`late`) and 375 px (`ok`): one slow line at 320 px and the 375 px row with its own width.
22. `NRD-614 AC10 SCreflow-sweep-12`: `/slow/` then a page with `hang-on-measure` and a 60 s answer deadline, spawned asynchronously: the slow line arrives while the sweep is still running; the test then kills the sweep and the fake.
23. `NRD-614 AC10 SCreflow-sweep-2 SCreflow-sweep-4`: `--only /,/gone/,/nope/` with `CHROME_PATH=/nonexistent`: stderr holds the missing line, the `HTTP 404` line and the start error in that order, each once.
24. `NRD-614 AC4`: the delta of this change (found under `openspec/changes/` or its archive by folder suffix) states the 20-second deadline, the 3 attempts, the 5 deletion tries and the stop.
25. `NRD-614 AC5 AC8 SCreflow-sweep-4 SCreflow-sweep-7`: the installed Chrome on a small build: `/` fits, `/slow/` waits for an image a test server never sends, `/after/` holds a 500 px block, `--widths 320`, load deadline 3000 ms: rows of `/` (`320/320`) and `/after/` (`500/320`), the slow line, exit 2. It skips without Chrome locally and fails without it when `CI=true` (`chromeAvailable()` from `tests/helpers/chrome-page.mjs`).
26. `NRD-614 AC5`: no file of `SHARED_SWEEP_TEST_FILES` contains `NRD-614`.

**Real-browser / e2e checks** (QA, after `pnpm build`):

- `pnpm check:reflow:dist` on this branch and on `develop`: same stdout, stderr and exit code (AC5), and no `reflow-sweep-*` folder left in the temp directory.
- `node scripts/reflow-sweep.mjs --only /,/contacto/ --widths 320,375`, stopping that Chrome with `kill -STOP <pid>` during the run: the sweep ends in about a minute with the stop lines, exit 2, and no Chrome left. The same with `kill -9 <pid>`: it ends at once.
- A copy of `dist/` with one page that loads an image from `http://10.255.255.1/x.png`: the page is named after 30 s, before the table, and the others are measured.

**ADRs relied on:** 0006 (node:test and TDD), 0011 (CI `verify` workflow). No new ADR: the fake Chrome is a test helper of one tool.

## Risks / Trade-offs

- [The fake drifts from the real protocol] → test 25 and the CI step itself run the installed Chrome.
- [Process tests can be slow or flaky on a loaded runner] → only waits that must expire use short deadlines; healthy starts get 5 s. The file adds about 25 s of waiting in sequence, while `node --test` runs files in parallel.
- [Several slow pages can still use up the 5-minute CI step, 30 s each] → accepted by the story; each one is already in the log when the step is cut (AC10).
- [A page whose script blocks Chrome's renderer for 30 s stops the whole sweep] → the PO decision is to stop when Chrome does not answer; the line names the page.
- [NRD-587 also plans real-Chrome tests] → the second story to merge reuses the first one's helpers; no ordering is needed.
