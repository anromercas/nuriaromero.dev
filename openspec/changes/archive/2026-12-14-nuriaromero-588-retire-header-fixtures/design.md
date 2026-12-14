## Context

See proposal.md - Why. `package.json` `check:reflow:dist` is today `node scripts/reflow-sweep.mjs --header --widths 320,375,768,1024,1280 --font browser --skip-parked`; `.github/workflows/ci.yml:74-75` runs `pnpm check:reflow:dist` with `timeout-minutes: 5`. Three shared tests read that script: `tests/reflow-ci.test.js:230-245` parses it with `script.split(/\s+/).slice(2)` (breaks on a chained command), `tests/reflow-sweep.test.js:178-211` requires `check:reflow:dist` to be the only package script calling the sweep, and `tests/ci-workflow.test.js` pins the CI step. The sweep's `--pill` (NRD-554, scoped to the site header by NRD-589) measures every rendered header control against `header nav` and requires `--header`.

`tests/header-text-zoom.test.js` (NRD-487 and NRD-543) pins the thresholds of `Header.astro` (`42.5rem`, `46rem`, `:51-66`), the classic-scrollbar arithmetic (`SCsite-header-2`, `:109-122`) and, at `:124-134`, compares them with `NEED_BELOW_1024 = 43.07` and `NEED_FROM_1024 = 45.07` measured by hand. NRD-555 (in this sprint, not designed yet) will retune the thresholds and keep its own guard for them; this story runs after it and retires the hand-measured widths that remain.

## Goals / Non-Goals

**Goals:**

- The header is guarded at 200 % by the real measure only, with no hand-copied widths.
- The 125-175 % gap where the bar is shown gets a real CI measure, inside the 5-minute step.
- This story's ids live only in its own test file.

**Non-Goals:**

- Changing the thresholds or their guard (NRD-555), or the drawer (NRD-587).
- Adding CI steps or touching `ci.yml`.

## Decisions

### D1 The 150 % pass is chained inside `check:reflow:dist`

`check:reflow:dist` becomes `node scripts/reflow-sweep.mjs --header --widths 320,375,768,1024,1280 --font browser --skip-parked && node scripts/reflow-sweep.mjs --header --pill --widths 1280 --font browser --text 150 --skip-parked`. A second package script or CI step was rejected: `tests/reflow-sweep.test.js:204-210` allows one package script calling the sweep and `tests/ci-workflow.test.js` pins one reflow step with its 5-minute timeout, and both are good rules. With `&&` the step fails with the first failing pass's exit code; the second pass only adds one width per page. `--pill` needs `--header`, which also checks the header controls against the window at 1280 px and 150 %.

### D2 The shared parse test reads the first command of the chain

`tests/reflow-ci.test.js` (the test that checks the 200 % visitor size) splits `check:reflow:dist` on ` && ` and parses the first command as today. The checks of the second command live in this story's file. This edit to a shared file is safe only after NRD-581 and NRD-580 have removed the other stories' ids from it.

### D3 Only hand-measured widths are retired

The test at `tests/header-text-zoom.test.js:124-134` is deleted. The rule for any similar constant NRD-555 adds: a number measured in a browser and copied into a test is retired; the thresholds read from the CSS, their exact pins (NRD-555's guard) and the classic-scrollbar arithmetic stay (refinement P3: headless Chrome cannot reproduce a classic scrollbar; NRD-555 AC2 covers it). `Header.astro:272-281` keeps the reason for the thresholds and the 768 px scrollbar margin but no longer cites `43.07rem` or `45.07rem`.

### D4 Criterion ids in the header test file become words

Because the story edits `tests/header-text-zoom.test.js`, its loose `AC<n>` ids would be credited to NRD-588 by `story-trace`. Each becomes `NRD-<story> criterion <n>`, the story being the one whose commit wrote that title (blame on 2026-12-14: lines 51, 109, 136 NRD-543; lines 68, 95, 156, 173, 193, 208, 218, 229 NRD-487; any line NRD-555 writes, NRD-555). `SCsite-header-<n>` ids stay: this story has no `site-header` scenario, so they cannot be credited to it. The check reuses `looseIdFindings` of `tests/helpers/reflow-name-guard.js` (NRD-581).

**Files** (all layer `app`):

- modify `package.json`: script `check:reflow:dist` only.
- modify `tests/reflow-ci.test.js`: the `check:reflow:dist` parse reads the first command of the chain (title already in words after NRD-580).
- modify `tests/header-text-zoom.test.js`: delete the hand-measured width test (and any NRD-555 equivalent); criterion ids to words.
- modify `src/components/Header.astro`: comment at `:272-281` only.
- create `tests/nrd-588-header-reflow-ci.test.js`: the only test file holding this story's ids.

**Interfaces:**

```text
check:reflow:dist =
  node scripts/reflow-sweep.mjs --header --widths 320,375,768,1024,1280 --font browser --skip-parked
  && node scripts/reflow-sweep.mjs --header --pill --widths 1280 --font browser --text 150 --skip-parked
```

**Data:** none (no schema, storage or settings change; no migration).

**Test plan (TDD order)** - all in `tests/nrd-588-header-reflow-ci.test.js`, using `parseArgs` and `fontPlan` from `scripts/lib/reflow-sweep.mjs`:

Task 1.1:

1. `NRD-588 AC5 SCci-verify-9`: `check:reflow:dist` is two `node scripts/reflow-sweep.mjs` commands joined by ` && `; the second parses to `header`, `pill`, widths `[1280]`, font `browser`, text `150`, `skipParked`, and `fontPlan` gives 24 px.
2. `NRD-588 AC1 AC2 SCci-verify-4 SCci-verify-8`: the first command parses to `header`, widths `[320, 375, 768, 1024, 1280]`, font `browser`, text `200`, `skipParked`, `fontPlan` 32 px, and `Layout.astro`'s root makes it 34 px.
3. `NRD-588 AC5 SCci-verify-5`: `ci.yml` has the job `timeout-minutes: 15` and exactly one step running `pnpm check:reflow:dist`, with `timeout-minutes: 5`.
4. `NRD-588 SCci-verify-1 SCci-verify-2 SCci-verify-3`: `summarize` of a row 337/320 exits 1 and `overflowSummary` names the path and `320 px`; fitting rows exit 0; both commands carry `--skip-parked` and `skipParkedPages` removes a parked route.
5. `NRD-588 SCci-verify-6`: the first command, run on a fake build with `CHROME_PATH=/nonexistent`, exits 2 with `cannot start Chrome` (pattern of `tests/reflow-ci.test.js`, copied, not imported).
6. `NRD-588 SCci-verify-7`: `package.json` has no browser driver dependency, `check:reflow:dist` is still the only script calling the sweep, and `ci.yml` has no `apt-get`, browser setup action or `npx` download.

Task 1.2:

7. `NRD-588 AC1 AC3`: `tests/header-text-zoom.test.js` and `src/components/Header.astro` contain no `43.07`, `45.07` or `NEED_` constant.
8. `NRD-588 AC4 SCci-verify-8`: the `ci-verify` delta of this change (under `openspec/changes/` or `openspec/changes/archive/`, folder suffix `nuriaromero-588-retire-header-fixtures`) has no scenario about «Reservar» at 1024 px and has the logo or menu button scenario; the `Header.astro` style comment cites no retired measure.
9. `NRD-588 AC6`: `looseIdFindings` of `tests/helpers/reflow-name-guard.js` finds no criterion id in `tests/header-text-zoom.test.js` and `tests/reflow-ci.test.js`, and neither file contains `NRD-588`.

**Real-browser / e2e checks** (QA, after `pnpm build`):

- `pnpm check:reflow:dist` exits 0 on the branch build; the log shows both passes and the CI step stays within 5 minutes (read the `verify` step duration on the PR).
- On a throwaway local copy, widen the header bar (for example a longer menu label) so «Reservar» passes the pill at 150 % and 1280 px: the second pass exits 1 naming `1280 px` and the control. Revert.
- On a throwaway local copy, push the logo past the window at 200 %: the first pass exits 1 naming the width and the control. Revert.

**ADRs relied on:** 0011 (CI `verify` workflow), 0006 (node:test and TDD).

## Dependencies on other sprint stories

- NRD-555 blocks NRD-588 (existing link): it retunes the thresholds and edits `tests/header-text-zoom.test.js` and the same `Header.astro` comment; this story retires what remains afterwards.
- NRD-581 and NRD-580 block NRD-588 (NRD-580 -> NRD-588 link added; NRD-581 -> NRD-580 exists): task 1.1 edits `tests/reflow-ci.test.js`, which must hold no other story's ids, and task 1.2 reuses the `tests/helpers/reflow-name-guard.js` helper of NRD-581.
- NRD-590: no code dependency. Both touch the reflow check; NRD-590 adds its own requirement to `ci-verify`, this story replaces a different one (REMOVED + ADDED), and a chained command still exits 2 when either pass exits 2.

## Risks / Trade-offs

- [The 150 % pass may find a real overflow on today's build] → a sweep on a stale local build of 2026-12-12 flagged `/tienda-online-sevilla/` at 1280 px (`div.plan-cta`, page 1287/1280), which NRD-546 may already have fixed on `develop`; task 1.1 runs the pass on a fresh build first and, if it fails, stops and reports instead of weakening the check (`package.json` `check:reflow:dist`).
- [The 150 % pass adds time to the 5-minute step] → one width per non-parked page; the developer records the step duration on the PR (`.github/workflows/ci.yml:74`).
- [NRD-555 is not designed yet] → task 1.2 states the retirement rule, not only today's lines (`tests/header-text-zoom.test.js:124-134`).
- [OpenSpec 2.0.0 refuses a MODIFIED requirement that drops a scenario, so the `ci-verify` requirement is REMOVED and re-ADDED under a new name with seven scenarios copied word for word] → the living spec loses the old requirement title; the Migration note says where it went. Its copied scenarios are claimed by tests 3-6 in this story's own file, short regression checks that duplicate a few shared assertions on purpose.
