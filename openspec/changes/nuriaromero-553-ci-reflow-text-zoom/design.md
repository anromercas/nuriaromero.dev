## Context

`scripts/reflow-sweep.mjs` serves a build over `node:http`, drives the installed Chrome over CDP and measures, per page and width, `scrollWidth` against the viewport and (with `--header`) every rendered header control against the window. Pure helpers live in `scripts/lib/reflow-sweep.mjs`.

**This story builds on NRD-554** (design on branch `feat/NRD-554-reflow-sweep-controls`, commit `4a807a1`): its `OPTIONS` table, `usageLine`/`helpText`, `fontPlan`, `rootFontStatement` and `measureScript(plan)`. Implementation starts only after NRD-554 is merged into `develop`; every path and symbol below refers to the code as NRD-554 leaves it.

On `origin/develop` (`16986ce`):

- No parked-page exclusion: `pages` is filtered only by `--only` (`scripts/reflow-sweep.mjs:214`), so the parked pages make every default run exit 1.
- Offenders are every `body *` element whose box passes the window (`scripts/reflow-sweep.mjs:149-151`), hidden or not: the closed drawer `#mobile-menu` (`visibility: hidden; transform: translateX(100%)`, `src/components/Header.astro:372-373`) is named as a culprit.
- Chrome is spawned with `stdio: "ignore"` (`scripts/reflow-sweep.mjs:82`): if it exits at start-up the sweep waits 10 s and says only "Chrome did not expose a debugging port" (`:94`).
- The parked list exists twice in pieces: `nicheRoutes` (`src/data/seo-intents.ts:200-205`) and `PARKED_EXTRA` (`scripts/lib/seo-inventory.mjs:127`), which together match PRD section 5 (`docs/PRD.md:49-52`).
- `verify` runs install, build, unit tests, SEO checks (`.github/workflows/ci.yml:62-65`), `timeout-minutes: 15` (`:22`); `tests/ci-workflow.test.js` pins the order. `tests/reflow-sweep.test.js:170-198` asserts that neither `ci.yml` nor any package script calls the sweep.

Measured on a fresh build of `16986ce` with `--header --widths 320,375,768,1024,1280`, `--font root` and `--font browser`: only the five parked pages overflow (320 and 375 px); no non-parked page and no header control fails. A full pass took about 10 s.

## Goals / Non-Goals

**Goals:** a required CI check that fails on a reflow regression of any non-parked public page or of the header at 320-1280 px, measured at the size a 200 % visitor sees, with messages that name page and width; one source for the parked pages; a start-up failure that names its reason; no dependency.

**Non-Goals:** the pill check (`--pill`) in CI; the open mobile drawer; text sizes other than 200 % in CI; changing the sweep's QA defaults; fixing the parked pages; removing the source-CSS tests.

## Decisions

### D1 One parked list in `src/data/seo-intents.ts`, pinned to the PRD

`parkedRoutes = [...nicheRoutes, "/seo-para-clinicas-capilares-sevilla/"]` is exported next to `nicheRoutes`. `classifyPath` in `scripts/lib/seo-inventory.mjs` marks `parked` from `intents.parkedRoutes` and `PARKED_EXTRA` is deleted, so the inventory and the reflow check read the same list. A test parses the bullet list under "Out of focus for now" in `docs/PRD.md` (every backticked path) and asserts it equals `parkedRoutes` as a set, so the PRD and the code cannot drift silently (AC5).

### D2 `--skip-parked` is an explicit option, not a CI mode

The sweep gains one flag in NRD-554's `OPTIONS` table; `parseArgs` returns `skipParked`. A pure `skipParkedPages(pages, parked)` returns `{ pages, skipped }`; `main()` applies it after `--only` and writes `reflow-sweep: skipped N parked page(s): <paths>` to stderr (stdout stays a valid table or JSON). QA runs without the flag are unchanged; CI behaviour lives in a package script, not in hidden defaults.

### D3 CI measures with `--font browser` at 200 %

AC6 asks for the size a visitor with 200 % browser text sees. `--font browser` sets Chrome's default font size to 32 px (NRD-554 `fontPlan({ font: "browser", text: 200 })` → `standardPx: 32`), leaves the site's `html { font-size: 106.25% }` to compute to 34 px, and makes rem media queries and rem container queries (`src/components/Header.astro:266-300`) resolve exactly as in that visitor's browser. The default root method (`"200%"` → 32 px) is not used in CI; changing the QA default stays out of scope.

### D4 One package script, one header pass

`package.json` `scripts."check:reflow:dist"` = `node scripts/reflow-sweep.mjs --header --widths 320,375,768,1024,1280 --font browser --skip-parked`. With `--header` each row carries both the page width (AC1) and the header controls against the window (AC2), so one pass covers both at all five widths (refinement: one header pass). The `:dist` suffix follows `check:seo:dist`: it needs an existing build.

### D5 The reflow step is the last step of `verify`

ADR 0011 puts new checks in `verify` as steps. The step `Reflow at 200 % text` runs `pnpm check:reflow:dist` after `pnpm check:seo:dist`, reusing the job's single build, with `timeout-minutes: 5`; the job keeps `timeout-minutes: 15` (AC7). Exit 1 (overflow) and exit 2 (setup or Chrome failure) both fail the step, so the required check blocks the merge exactly as today.

### D6 Chrome comes from the runner image; `--no-sandbox` only under `CI=true`

`ubuntu-latest` ships Google Chrome as `google-chrome`, the sweep's Linux default (`chromePath`, `scripts/lib/reflow-sweep.mjs:72-78`), so nothing is installed (AC4). A pure `chromeArgs(profile, env)` returns today's flags plus `--no-sandbox` when `env.CI === "true"`: Ubuntu 24.04 restricts the user namespaces Chrome's sandbox needs, and Chrome only loads the job's own build from `127.0.0.1`. Recorded in the ADR 0011 amendment.

### D7 Start-up failures carry Chrome's own reason

`launchChrome` spawns with `stdio: ["ignore", "ignore", "pipe"]`, keeps the last 8 KB of stderr (draining it for the whole run so the pipe never blocks), and races the port wait against the child's `exit` event. A pure `startupFailure({ code, signal, stderr })` returns `exited with code <n>: <last non-empty stderr line>` (or, when a signal stopped it, `killed by <signal>: <last non-empty stderr line>` / `killed by <signal>: (no output)`, SCreflow-sweep-13); a spawn `error` keeps its message (`spawn <path> ENOENT`). `main()` reports `cannot start Chrome at <path>: <reason>` and exits 2 (AC8).

### D8 Offenders are rendered elements only; overflows are summarized

A pure `isOffender(rect, visibility, vw)` (`visibility === "visible" && rect.width > 0 && rect.right > vw + 0.5`) is injected into the measure script with `${isOffender.toString()}`, so the page and the unit test run the same function and the closed drawer stops being listed. The verdict still comes from `scrollWidth` only. A pure `overflowSummary(rows)` returns one `reflow-sweep: OVERFLOW <path> at <w> px: page <pw>/<vw>` line per overflowing row, plus ` header <selector> "<text>" left=<l> right=<r>` causes; `main()` writes them to stderr after the table, so a CI failure names page, width and control without scrolling 135 rows (AC1, AC2).

### D9 Tests of this story in their own file

New cases go to `tests/reflow-ci.test.js`, titled `NRD-553 AC<n> SC<capability>-<n> ...`. `tests/reflow-sweep.test.js` changes only the default `parseArgs` shapes (`skipParked: false`) and the two CI assertions of the `SCreflow-sweep-4 (NRD-478 criterion 4)` case, keeping its title words (`tests/reflow-sweep-test-names.test.js` counts them). `ci.yml` and `tests/ci-workflow.test.js` change together in the infra subtask (ADR 0011, NRD-311 amendment).

## Files

- `src/data/seo-intents.ts` (app): export `parkedRoutes`.
- `scripts/lib/seo-inventory.mjs` (app): `classifyPath` reads `intents.parkedRoutes`; delete `PARKED_EXTRA`.
- `scripts/lib/reflow-sweep.mjs` (app): `OPTIONS` entry `--skip-parked`; `parseArgs` → `skipParked`; add `skipParkedPages`, `isOffender`, `overflowSummary`, `chromeArgs`, `startupFailure`.
- `scripts/reflow-sweep.mjs` (app): import `parkedRoutes` from `../src/data/seo-intents.ts`; apply `skipParkedPages`; measure script uses `isOffender`; `launchChrome` uses `chromeArgs`, captures stderr and the `exit` event; stderr skipped line and `overflowSummary` lines; header comment ("not part of CI" → "CI runs it through check:reflow:dist").
- `package.json` (app): `scripts."check:reflow:dist"` only; no dependency change.
- `CLAUDE.md` (app, shared doc): one line under Comandos for `pnpm check:reflow:dist` (needs `dist/` and Chrome).
- `tests/reflow-ci.test.js` (app, new); `tests/reflow-sweep.test.js` (app): default shapes and the CI assertions of the `SCreflow-sweep-4` case.
- `.github/workflows/ci.yml` (infra): step `Reflow at 200 % text`. `tests/ci-workflow.test.js` (infra, ADR 0011): reflow step contract.
- `docs/adr/0011-ci-verify-workflow.md`, `docs/adr/README.md` (TL, written with this design).

## Interfaces

```js
// src/data/seo-intents.ts
export const parkedRoutes: string[]   // [...nicheRoutes, "/seo-para-clinicas-capilares-sevilla/"]

// scripts/lib/reflow-sweep.mjs (on top of NRD-554)
export function parseArgs(argv): { /* NRD-554 fields */, skipParked: boolean }
export function skipParkedPages(pages: string[], parked: string[]): { pages: string[], skipped: string[] }
export function isOffender(rect: { width: number, right: number }, visibility: string, vw: number): boolean
export function overflowSummary(rows: SummarizedRow[]): string[]   // [] when no row overflows
export function chromeArgs(profile: string, env: Record<string, string | undefined>): string[]
export function startupFailure(info: { code: number | null, signal: string | null, stderr: string }): string
```

```yaml
# .github/workflows/ci.yml, after "SEO build checks"
      - name: Reflow at 200 % text
        timeout-minutes: 5
        run: pnpm check:reflow:dist
```

## Data

None: no storage, schema or settings. `src/data/seo-intents.ts` gains a derived constant; `seo/` inventory output is unchanged (same paths marked `parked`).

## Test plan (TDD order)

Task 1.1 (RED first, `tests/reflow-ci.test.js`):

1. AC5, SCreflow-sweep-10, SCci-verify-9: the backticked paths under "Out of focus for now" in `docs/PRD.md` equal `parkedRoutes` as a set; `classifyPath(p, intents).status === "parked"` for every one of them and for no `serviceRoutes` entry outside them; `scripts/lib/seo-inventory.mjs` no longer contains `PARKED_EXTRA` or a path literal of a parked page. Existing `tests/seo-inventory.test.js` stays green.

Task 1.2 (RED first, `tests/reflow-ci.test.js`, pure helpers, no Chrome):

2. AC5, SCreflow-sweep-9, SCci-verify-9: `parseArgs(["--skip-parked"]).skipParked === true`, default `false`; `skipParkedPages(["/", "/web-para-clinicas-sevilla/", "/seo-para-clinicas-capilares-sevilla/", "/404.html"], parkedRoutes)` gives pages `["/", "/404.html"]` and both parked paths in `skipped`; `helpText()` names `--skip-parked`.
3. SCreflow-sweep-6: `isOffender` is false for `visibility: "hidden"` past the edge, false for width 0, false at `right = vw + 0.4`, true for a visible box at `right = vw + 17`.
4. AC1, AC2, SCreflow-sweep-11, SCci-verify-6, SCci-verify-7: `overflowSummary(summarize(rows).rows)` for a `/recursos/` row at 320 (337/320) and a `/` row at 1024 with a `headerOffenders` entry `a.header-bar-cta "Reservar" left=990 right=1050` returns the two lines of the spec scenario.
5. AC3, SCci-verify-8, SCreflow-sweep-2: rows that all fit give `exitCode` 0 and `overflowSummary` `[]`.
6. SCreflow-sweep-8: `chromeArgs("/p", {})` equals today's flag list; `chromeArgs("/p", { CI: "true" })` adds `--no-sandbox` only; `CI: "false"` adds nothing.
7. AC8, SCreflow-sweep-7, SCreflow-sweep-13, SCci-verify-12: `startupFailure({ code: 1, signal: null, stderr: "a\nFATAL: No usable sandbox!\n\n" })` → `exited with code 1: FATAL: No usable sandbox!`; signal cases → `killed by SIGTRAP: FATAL: No usable sandbox!` (stderr `"FATAL: No usable sandbox!\n"`) and `killed by SIGKILL: (no output)` (empty stderr); empty stderr → `exited with code 1: (no output)`.
8. Update the default `parseArgs` shapes in `tests/reflow-sweep.test.js` (and NRD-554's `tests/reflow-sweep-options.test.js` if it compares the whole object) with `skipParked: false`; every existing case stays green.

Task 1.3 (RED first, `tests/reflow-ci.test.js`):

9. AC8, SCreflow-sweep-7, SCci-verify-12: spawn `scripts/reflow-sweep.mjs --dist <tmp>` on a `mktemp` build (one `sitemap-0.xml` naming `/`, an `index.html`) with `CHROME_PATH` set to a `mktemp` shell script that prints `FATAL: No usable sandbox!` to stderr and exits 1: exit 2 in under 5 s, empty stdout, stderr matches `cannot start Chrome at .*: exited with code 1: FATAL: No usable sandbox!`. Same with `CHROME_PATH=/nonexistent-chrome`: exit 2, stderr names `ENOENT`.
10. AC6, SCci-verify-10: the `check:reflow:dist` script runs `node scripts/reflow-sweep.mjs`; `parseArgs` of its arguments gives `header: true`, widths `[320, 375, 768, 1024, 1280]`, `font: "browser"`, `text: 200`, `skipParked: true`; `fontPlan` of that gives `standardPx: 32`; 32 × the root percent read from `src/layouts/Layout.astro` / 100 = 34.
11. AC1, AC2, AC5, SCreflow-sweep-9, SCreflow-sweep-6, SCreflow-sweep-11: source checks that `scripts/reflow-sweep.mjs` imports `parkedRoutes` from `../src/data/seo-intents.ts`, calls `skipParkedPages` only when `args.skipParked`, injects `isOffender.toString()` into the measure script, uses `chromeArgs(` in `launchChrome`, and writes `overflowSummary(` lines with `process.stderr.write`.
12. AC4, SCreflow-sweep-4, SCci-verify-13: update the `SCreflow-sweep-4 (NRD-478 criterion 4)` case in `tests/reflow-sweep.test.js`: imports still `node:` or relative; no browser-driver dependency; the only package script containing `reflow-sweep` is `check:reflow:dist`; `ci.yml` still has no literal `reflow-sweep` (it calls the package script). Rename only the end of its title ("nothing new is installed; CI runs it only through check:reflow:dist"), keeping `SCreflow-sweep-4 (NRD-478 criterion 4)`.

Task 1.4 (infra, RED first, `tests/ci-workflow.test.js`):

13. SCci-verify-2, SCci-verify-4, SCci-verify-5, AC7, SCci-verify-11: the marker list of "verify steps run in the required order" ends with `pnpm check:reflow:dist`; a new case `NRD-553 SCci-verify-5 SCci-verify-11 AC7 ...` asserts exactly one `run: pnpm check:reflow:dist`, after `run: pnpm check:seo:dist`, a `timeout-minutes: 5` inside that step's block, and the job's `timeout-minutes: 15`.
14. AC4, SCci-verify-13: a case asserts `ci.yml` has no `apt-get`, no `setup-chrome`/`browser-actions`, no `npx`, and still `runs-on: ubuntu-latest`.
15. AC3, SCci-verify-8, SCci-verify-1, SCci-verify-3: unchanged existing cases ("runs the unit tests once, after the single build", "verify steps run in the required order", `tests/ci-dist-guard.test.js`) stay green; the PR's own `verify` run is the end-to-end proof (Real-browser checks).

Then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:reflow:dist`.

## Real-browser / e2e checks

- After `pnpm build` on the story branch: `pnpm check:reflow:dist` exits 0, stderr lists the five parked pages as skipped and no `OVERFLOW` line (AC3, AC5); the run takes well under a minute.
- In Chrome DevTools on any page with the browser font size set to 32 px (Settings > Appearance > Customize fonts): `getComputedStyle(document.documentElement).fontSize` is `34px`, the same as in the sweep with `--font browser` (AC6).
- Scratch build (never committed): add `style="min-width: 400px"` to an element of `/recursos/` → `pnpm check:reflow:dist` exits 1 and stderr names `/recursos/ at 320 px` (AC1). Separately give `.header-bar-cta` `margin-left: 400px` → exit 1, a line naming `1024 px` (and 1280) and `"Reservar"`, while `node --test tests/header-text-zoom.test.js` stays green (AC2).
- `CHROME_PATH=/nonexistent pnpm check:reflow:dist` exits 2 with `cannot start Chrome at /nonexistent: spawn /nonexistent ENOENT` (AC8).
- On the PR: the `verify` log shows the `Reflow at 200 % text` step passed, its duration (expected under 2 minutes, AC7), and no `--no-sandbox` start-up error; total job time under 15 minutes.
- `git diff origin/develop -- package.json` touches only `scripts` and `pnpm-lock.yaml` is unchanged (AC4).

## ADRs

ADR 0011 amended (2026-12-14, NRD-553): reflow step in `verify`, runner-image Chrome, `--no-sandbox` under `CI`, parked list in `src/data/seo-intents.ts`. Relies on ADR 0003 (data in `src/data`), ADR 0006 (node:test, TDD).

## Risks / Trade-offs

- [Dependency] Builds on NRD-554's code and copies its MODIFIED text of the `reflow-sweep` requirement "QA measures page width against viewport width with text at 200 %" (branch `feat/NRD-554-reflow-sweep-controls`, `4a807a1`). If NRD-554's delta changes before it is archived, re-copy the requirement from the living spec on `develop` before archiving this change, so archive does not revert NRD-554's `--text` wording.
- [Risk] The runner image owns Chrome: a future `ubuntu-latest` without Chrome or with another sandbox policy fails `verify` (exit 2 with the reason, never a silent pass). Pinning `ubuntu-24.04` was rejected because `tests/ci-workflow.test.js` pins `ubuntu-latest` and ADR 0011 chose it.
- [Risk] Entrance animations or late font swaps could move a box during measurement; the sweep waits for `document.fonts.ready` and two frames, and no false positive appeared on today's build. A flaky row would show in the summary with its page and width.
- [Trade-off] The pill check (NRD-554 `--pill`) and the open mobile drawer stay out of CI; a control that leaves the pill but stays inside the window is still caught only by QA.
- [Trade-off] The source-CSS tests with copied constants (`tests/header-text-zoom.test.js:115-122`) stay; they can go stale but now only as extra guards, since CI measures the real layout.
- [Trade-off] `--no-sandbox` in CI: acceptable because Chrome loads only the job's own build from `127.0.0.1` in a throwaway profile; locally the sandbox stays on.
