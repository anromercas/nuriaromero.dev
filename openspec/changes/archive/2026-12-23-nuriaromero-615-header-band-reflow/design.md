## Context

- `package.json:17` chains two passes: 200 % at five widths with `--header --open-details`, and 150 % at 1280 px with `--header --pill`. In CI the whole step takes 15 s today (develop run of 2026-12-23) of its 5-minute limit.
- The bar shows inside `@container site-header (min-width: 43.1rem)` from 768 px and `(min-width: 46rem)` from 1024 px (`src/components/Header.astro:298-328`). The container is the content box of `.site-header`, whose side padding is `md:px-1` and `lg:px-3`; the root font is `106.25%` (`Layout.astro`).
- `TEXT_SIZES` (`scripts/lib/reflow-sweep.mjs:70`) has no 100. `overflowSummary` (`:247`) does not say the text size.
- `PILL_MEASURE` (`scripts/reflow-sweep.mjs:377`) measures whatever controls are rendered, so when the menu button replaces the bar the check passes without measuring the bar.
- `tests/header-text-zoom.test.js` and `tests/header-zoom-gap.test.js` each define `block` and the threshold regex. `tests/nrd-588-header-reflow-ci.test.js`, `tests/nrd-617-open-details.test.js` and `tests/reflow-ci.test.js:225` take the passes by position. `tests/reflow-ci.test.js:82` cites «A header that pushes «Reservar» out of the window fails the check», retired by NRD-588, and `tests/nrd-580-reflow-scenario-ids.test.js` requires that name.

Measured on 2026-12-23 in the installed Chrome, on a build of NRD-685 (same header as `develop`), scrollbar hidden: at 125 % the bar shows from 927 px (menu button at 926) and at 1024 px; at 150 % from 1212 px (menu button at 1211 and at 1023); at 100 % at 768 and 1024 px. No control leaves the pill at any of them.

## Goals / Non-Goals

**Goals:** the bar is measured at the tightest window of each band and size; a failure says page, width and size; what CI measures is written once per document and checked.

**Non-Goals:** changing the header; measuring the menu button or drawer (NRD-587).

## Decisions

### D1 The narrowest widths are computed from the source CSS by one module

`scripts/lib/header-bar.mjs` parses the `<style>` of `Header.astro` into its two bands and computes `ceil((threshold + 2 * padding) * rootPx)`, never below the start of the band; at or past the end of the band there is no such window. It lives in `scripts/lib` because both the sweep and the header tests use it, which gives AC5 its single helper. Typing 927 and 1212 in `package.json` was rejected by the story. Probing the build in Chrome was rejected too: it would accept any threshold the build has, also a wrong one, and needs many visits. If the build and the source differ, D3 fails with the width and size.

### D2 The words `tablet-bar` and `desktop-bar` are values of `--widths`

The passes read `--widths 768,1024 --text 100`, `--widths tablet-bar,1024 --text 125` and `--widths desktop-bar --text 150`, all with `--header --pill --bar --font browser --skip-parked`. `parseArgs` stays pure and returns the words; `main` replaces them with numbers before anything else, so rows, JSON and failure lines only show pixels.

### D3 `--bar` is one option with one meaning: this run measures the bar

It sends `Emulation.setScrollbarsHidden { hidden: true }` once, after the font size, and makes the row fail when `#mobile-menu-btn` is rendered or `.header-desktop-nav` is not. `PILL_MEASURE` returns that as `barShown`; only a `--bar` run reads it, so 320 and 375 px and the 200 % pass are not affected (AC7 note). `barMissing` is a field of the row and `summarize` counts it as an overflow (exit 1), because the page was measured and is wrong; exit 2 stays for pages that were not measured.

### D4 The text size goes in the summary lines only

`overflowSummary(rows, text)` writes `at <width> px, text <n> %:`. The `did not load`, `stopped on` and `not measured` lines describe a page that was not measured and stay as they are. The table keeps its columns: it is one run with one size, and stderr is what the CI reader uses.

### D5 The passes are found by what they measure, not by position

`tests/helpers/reflow-passes.mjs` parses the script into passes, finds one by text size and compares the measures with an expected list, returning one line per gap (`text 125 %: 1024 px not measured`). The comparison is a pure function of a list of passes, so a test reorders and removes passes and checks the result (AC6).

### D6 Documents state the measures in one fixed form

CLAUDE.md, the header comment and the `ci-verify` requirement use `<size> %: <w>, <w> y|and <w> px`, separated by `;`. A test parses that form in the three and compares each with the resolved passes, so a new threshold or pass fails until the documents follow. Cost accepted: a story that changes a threshold also updates the three texts.

### D7 The step name changes in an infra subtask, with its test in the same commit

`.github/workflows/ci.yml:81` becomes `Reflow and header bar`. The file belongs to infra; `tests/ci-workflow.test.js:222-224` pins the name, so both change in one commit, as in NRD-586. Order, timeouts, triggers, permissions and the required check stay.

**Files**

Layer `app`:

- create `scripts/lib/header-bar.mjs`, `tests/helpers/reflow-passes.mjs`, `tests/helpers/real-sweep.mjs`, `tests/nrd-615-header-bar.test.js`.
- modify `scripts/lib/reflow-sweep.mjs` (`OPTIONS`, `TEXT_SIZES`, `parseArgs`, `summarize`, `formatTable`, `overflowSummary`), `scripts/reflow-sweep.mjs` (widths, scrollbar, `PILL_MEASURE`, row, summary call).
- modify `package.json` (`check:reflow:dist` only), `CLAUDE.md:12`, the CSS comment of `src/components/Header.astro` (comment only, it keeps naming `check:reflow:dist`).
- modify tests: `tests/header-text-zoom.test.js`, `tests/header-zoom-gap.test.js` (shared helper); `tests/reflow-ci.test.js` (title at `:82`, whose data also gets a `button#mobile-menu-btn` offender at 320 px; lines; passes), `tests/nrd-580-reflow-scenario-ids.test.js` (the retired name becomes «A header that pushes the logo or the menu button out of the window fails the check»), `tests/nrd-588-header-reflow-ci.test.js`, `tests/nrd-617-open-details.test.js` (passes and lines), `tests/nrd-614-reflow-deadlines.test.js:250` and any other literal `OVERFLOW` line.

Infra: `.github/workflows/ci.yml` (step name) with `tests/ci-workflow.test.js`.

The shared sweep test files name stories and criteria in words (NRD-562 guard); ids go only in `tests/nrd-615-header-bar.test.js`.

**Interfaces:**

```js
// scripts/lib/header-bar.mjs
export function cssBlock(source: string, open: RegExp): string; // body of the first block; throws naming `open`
export function headerStyle(headerSource: string): string;
// { tablet: { from: 768, to: 1024, threshold, sideRem, inner, outer }, desktop: { from: 1024, to: Infinity, ... } }
export function headerBands(headerSource: string);
export function rootFontPercent(layoutSource: string): number;
// null when no window of the band shows the bar
export function narrowestBar({ header, layout, band, text }): number | null;

// scripts/lib/reflow-sweep.mjs
export const BAR_WIDTHS = { "tablet-bar": "tablet", "desktop-bar": "desktop" };
parseArgs(argv) // + bar: boolean; widths: (number | keyof BAR_WIDTHS)[]
export function resolveWidths(widths, text, narrowest: (band) => number | null): number[]; // throws UsageError
export function overflowSummary(rows, text: number): string[];

// tests/helpers/reflow-passes.mjs
export function reflowPasses(script?: string): { command: string, argv: string[], args }[];
export function passAt(passes, text: number);           // throws naming the size
export function missingMeasures(passes, expected): string[];

// tests/helpers/real-sweep.mjs: the real script and the installed Chrome on a small build
export function chromeGate({ chrome, ci }): { skip: string | false, ready: boolean };
export function buildSite(pages: Record<string, string>): { dist: string, remove(): void };
export function realSweep(dist: string, argv: string[]): Promise<{ stdout, stderr, code, rows }>; // adds --json when asked
```

`chromeGate` follows `buildGate` of `tests/helpers/published-css.mjs`: without Chrome, skip with a reason locally and fail in CI.

**Data:** none.

**Test plan (TDD order)** in `tests/nrd-615-header-bar.test.js` unless another file is named.

Task 1.1:

1. `NRD-615 SCreflow-sweep-15`: `narrowestBar` on the real sources gives 768, 1024 (100 %), 927, 1024 (125 %), `null`, 1212 (150 %); on a source with 44rem instead of 43.1rem the 125 % tablet width is 946.
2. `NRD-615 AC5 SCreflow-sweep-18`: no `tests/header-*.test.js` file defines a `block` function or a `@container site-header` threshold regex. The migrated header tests stay green with the same number of tests.

Task 1.2:

3. `NRD-615 SCreflow-sweep-5 SCreflow-sweep-6`: `--text 100` parses, gives 16 px with the browser method and factor 1 with the root method; 110 is a usage error.
4. `NRD-615 SCreflow-sweep-13 SCreflow-sweep-16`: usage errors of `--bar`, the words and `tablet-bar` at 150 %, with `CHROME_PATH=/nonexistent` (exit 2 and no start-up line).
5. `NRD-615 AC8 SCreflow-sweep-7 SCreflow-sweep-8 SCreflow-sweep-9`: `overflowSummary` with page, header, pill and bar causes at 200 and 150 %.
6. `NRD-615 AC7 SCreflow-sweep-11`: `summarize`, `formatTable` and the summary of a row with `barMissing`.
7. Real Chrome, `NRD-615 AC1 AC7 SCreflow-sweep-11 SCreflow-sweep-12 SCreflow-sweep-14`: a small page, 2000 px tall, whose `header.site-header` has a bar and a `#mobile-menu-btn` switched by a container query at exactly the window width: with `--bar` the bar shows (this fails in CI if the scrollbar is not hidden); one pixel narrower gives the `bar` line and exit 1; a wide bar control gives the `pill` line with width, size and control; the same page without `--bar` has no `barMissing`.

Task 1.3:

8. `NRD-615 AC1 AC6 SCci-verify-13`: the passes of `package.json` have no missing measure; each permutation neither; each removal gives exactly the lines of that size.
9. `NRD-615 AC1 SCci-verify-9 SCci-verify-10 SCci-verify-11 SCci-verify-12`: the three bar passes parse with header, pill, bar, browser font and parked skip, and the 200 % pass has no `--bar`.
10. `NRD-615 AC3 SCci-verify-14`: the three documents state the resolved measures (`requirementText` for the spec).
11. `NRD-615 AC4 SCreflow-sweep-17`: every scenario cited by the shared titles exists in the living specs or an open change; a made-up title gives a finding. Move `scenariosNamed` from `tests/nrd-580-reflow-scenario-ids.test.js` to `tests/helpers/reflow-name-guard.js` and use it in both.
12. AC2, SCci-verify-3, SCci-verify-6: `pnpm check:reflow:dist` on the build passes; the duration of the CI step goes in the PR.

Task 1.4 (infra), in `tests/ci-workflow.test.js`:

13. `NRD-615 AC3 SCci-verify-14`: the reflow step is found by its command, its name has no `%` and no digit, and it keeps `timeout-minutes: 5`.

Scenarios copied without a change in meaning keep their tests: `tests/reflow-sweep-options.test.js` (text sizes), `tests/nrd-617-open-details.test.js` (open details), `tests/nrd-588-header-reflow-ci.test.js` and `tests/reflow-ci.test.js` (CI passes).

**Real-browser / e2e checks** (QA, after `pnpm build`):

- `pnpm check:reflow:dist` exits 0; note its duration. The rows show 768, 1024, 927, 1024 and 1212 px.
- On a copy of `dist/`, with a longer «Reservar» label that does not wrap: exit 1, and the line names page, width, size and control. With `43.1rem` replaced by `50rem` in the copied CSS: the `mobile menu shows` line at 768 px, text 100 %.
- The header looks the same as on `develop` (only a comment changes).

**ADRs relied on:** 0011 (verify workflow, single required check), 0006. No new ADR: the check gains passes, not a new kind of check.

## Risks / Trade-offs

- [`Emulation.setScrollbarsHidden` is an experimental command] -> it answers in the Chrome used here; if a future one refuses it, the sweep stops with exit 2 and the reason, never a false pass.
- [Passes are chained with `&&`, so a failure hides the later ones] -> as today; the first failure already fails the check.
- [Five more visits per page] -> the step takes 15 s today for five visits per page; expected well under one minute.
- [NRD-587 edits `PILL_MEASURE` and the 200 % pass] -> this story goes first (`Blocks`); the requirement lets the 200 % pass gain options.
