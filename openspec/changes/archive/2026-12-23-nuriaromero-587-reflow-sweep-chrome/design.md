## Context

- `scripts/reflow-sweep.mjs`: `HEADER_MEASURE` (`:339`) collects `header a, header button, header img` of the whole document, so a blog post's `<header class="post-header">` counts. `PILL_MEASURE` (`:377`) takes `document.querySelector("header nav")`, the first one on the page. Both are strings evaluated in the page.
- `pillOffenders` (`scripts/lib/reflow-sweep.mjs:87`) ignores everything inside `#servicios-menu`.
- Tests: `tests/reflow-sweep-options.test.js:302-326` read both strings with regexes and pin the wide selector. `tests/nrd-614-reflow-deadlines.test.js` has one test with the installed Chrome. `tests/helpers/fake-chrome.mjs:173` recognises the header measure by the text `servicios-menu a`.
- The drawer (`#mobile-menu`) is `position: fixed`, so it never widens the page. It opens with a 0.3 s transition; the submenu (`#mobile-submenu-servicios`) is `inert` while folded.

Measured on 2026-12-23 in the installed Chrome on a build of NRD-685 (`/`, text at 200 %): no control leaves the pill at 320, 375, 768, 1024 or 1280 px (`#mobile-menu-btn` ends at 269 of 294.5 px at 320 and at 324 of 349.5 px at 375); the drawer and its controls fit at 320, 375, 768 and 1280 px, folded and unfolded. At 100, 125 and 150 % the «Servicios» panel stays between the sides of the pill at every measured width. So the new checks pass on today's site.

This change is designed on top of NRD-615 (`Blocks`), which adds `--bar`, `barShown` in the pill measure, `overflowSummary(rows, text)`, `tests/helpers/real-sweep.mjs` and `tests/helpers/reflow-passes.mjs`. Merge `develop` into the branch before starting.

## Goals / Non-Goals

**Goals:** a wrong measure fails a test that ran it; CI sees the pill and the drawer at 200 %.

**Non-Goals:** user-interface changes; judging vertical overflow of the drawer.

## Decisions

### D1 The measures move to one module with one shared beginning

`scripts/lib/header-measures.mjs` exports `HEADER_MEASURE`, `PILL_MEASURE` and `DRAWER_MEASURE`, built from one `PRELUDE` string with `frames`, `rendered`, `label`, `text`, `box` and `site` (`document.querySelector("header.site-header")`). Today those helpers are written twice and a test compares them as text. The script keeps the CDP calls. The header measure keeps the text `servicios-menu a`, which the fake Chrome looks for.

### D2 The site header is `header.site-header`, and its absence is an error

It is the class that names the container of the header's own CSS, present in every swept page (only a private report under `/informes/`, outside the sitemap, lacks it). A measure on a page without it throws `site header not found`, which follows the existing stop path (exit 2): an empty list would be a silent pass. The article header of a post is then never read, by either measure.

### D3 Each control is judged against its own `nav`

`PILL_MEASURE` returns `{ pills, controls, barShown }`: the boxes of the rendered `nav` elements of the site header, and for each control the index of its closest `nav` (0 when it has none). `pillOffenders(pills, controls)` compares each with its pill. The row's `pill` is the first one, rounded. No rendered `nav` is the existing `header pill not found` error.

### D4 The panel is judged by its sides, together with its links

After opening «Servicios», found by `button[aria-controls="servicios-menu"]` and not by its name, the measure adds `#servicios-menu` itself to the controls, flagged `inDropdown` like its links. `pillOffenders` skips top and bottom for flagged ones. If the button is rendered and the panel is not after the click, the measure throws, so a broken panel is not a pass.

### D5 `--drawer` runs the real menu with its transitions off

`DRAWER_MEASURE` returns `[]` when `#mobile-menu-btn` is not rendered. Otherwise it adds a temporary `<style>` that removes the transitions of the drawer and the submenu, clicks the button, waits two frames, checks that the drawer is visible, collects offenders, clicks `button[aria-controls="mobile-submenu-servicios"]`, checks that the submenu is no longer `inert`, collects again, closes with `#mobile-menu-close` and removes the style. Waiting for the transitions would add more than a second per page and width. Elements inside `[inert]` are skipped, so links of the folded submenu are not judged. An element found in both states is listed once. It runs last in the visit, after the page, header and pill measures.

The comparison is a pure function, `drawerOffenders`, as `pillOffenders` is. Both lists of failures share the format of the header lines, with the word `drawer`.

### D6 The 200 % pass carries both options at its five widths

The story asks for 320 and 375 px. At 200 % the menu button also shows at 768, 1024 and 1280 px, and the drawer is measured there too: it passes today and needs no extra pass. The new options go after the existing ones, because `tests/nrd-617-open-details.test.js` reads the beginning of the command in the spec.

### D7 Sample pages, not the built site, prove the measures

Each fault needs a page that has it, and the unit suite must run without a build. `tests/helpers/header-pages.mjs` builds a page with a site header, the `Servicios` panel, the menu button, the drawer and a few lines of inline script, and takes one fault at a time. The real site is covered by the CI pass.

**Files** (all layer `app`):

- create `scripts/lib/header-measures.mjs`, `tests/helpers/header-pages.mjs`, `tests/nrd-587-header-measures-chrome.test.js`.
- modify `scripts/reflow-sweep.mjs` (imports, header and pill calls, drawer call, row fields), `scripts/lib/reflow-sweep.mjs` (`OPTIONS`, `parseArgs`, `pillOffenders`, `drawerOffenders`, `summarize`, `formatTable`, `overflowSummary`).
- modify `tests/reflow-sweep-options.test.js`: the calls of `pillOffenders`, and the two source tests at `:302` and `:311`, which now read the new module and the site-header selector; keep their scenario names in the titles (NRD-580 guard) and no loose ids (NRD-562 guard).
- modify `tests/helpers/fake-chrome.mjs` only if its answers no longer fit the new shapes.
- modify `package.json` (200 % pass of `check:reflow:dist`), `CLAUDE.md:12` and the CSS comment of `src/components/Header.astro` (say that at 200 % CI also measures the pill and the open menu; keep the fixed form of the widths that NRD-615 checks).

**Interfaces:**

```js
// scripts/lib/header-measures.mjs (strings for Runtime.evaluate)
export const HEADER_MEASURE, PILL_MEASURE, DRAWER_MEASURE;
// PILL_MEASURE  -> { pills: Box[], controls: Control[], barShown: boolean }
// DRAWER_MEASURE -> null | { viewport: number, states: { drawer: Control, controls: Control[] }[] }
// Box = { left, right, top, bottom }; Control = Box & { selector, text, nav?: number, inDropdown?: boolean }

// scripts/lib/reflow-sweep.mjs
export function pillOffenders(pills: Box[], controls: Control[]): Offender[];
export function drawerOffenders(measured): Offender[]; // null -> []
parseArgs(argv) // + drawer: boolean, needs --header
// Offender = { selector, text, left, right }, whole pixels, 0.5 px tolerance on the raw edges
```

**Data:** none.

**Test plan (TDD order)** in `tests/nrd-587-header-measures-chrome.test.js` unless another file is named. The Chrome tests use `chromeGate`, `buildSite` and `realSweep`. Before each implementation step, run the new test against the current measure and see it fail.

Task 1.1:

1. `NRD-587 AC4 SCreflow-sweep-20 SCreflow-sweep-21 SCreflow-sweep-22`: `chromeGate` without Chrome skips with a reason that names Chrome locally and is not ready in CI; every Chrome test of the file uses it.
2. `NRD-587 AC1 SCreflow-sweep-2`: the sample page at 125, 150 and 175 %, three widths each: three rows, the control of the scenario marked from 150 %.
3. `NRD-587 AC7 SCreflow-sweep-3 SCreflow-sweep-12`: a post page with an article header, placed before the site header in one case and after it in the other, whose link is outside the window and the pill: no offender. The same page with a site header control outside: named in both lists.
4. `NRD-587 AC2 SCreflow-sweep-6 SCreflow-sweep-9`: at 320 and 375 px a control outside the pill in the first `nav`, then in the second: each time the width and the control are named.
5. `NRD-587 AC3 SCreflow-sweep-5 SCreflow-sweep-10`: panel past the left edge, past the right edge, one long link past the right edge, and only below: three failures with their width and one pass.
6. `NRD-587 SCreflow-sweep-11`: the JSON row has `pill` with whole pixels at the four widths.
7. `NRD-587 SCreflow-sweep-13`: a page without the site header and one whose header has no `nav`: exit 2 and the reason.
8. In `tests/reflow-sweep-options.test.js`: the pure cases of `pillOffenders` with several pills and flagged controls.

Task 1.2:

9. `NRD-587 SCreflow-sweep-19`: `--drawer` without `--header` is a usage error; the help names the option.
10. `NRD-587 AC6 SCreflow-sweep-14`: pure cases of `drawerOffenders` (0.5 and 0.6 px, left and right, drawer and control, repeated element), the table line and the summary line.
11. `NRD-587 AC6 SCreflow-sweep-14 SCreflow-sweep-15 SCreflow-sweep-16`: in Chrome at 320 and 375 px with the text at 200 %: drawer wider than the window, submenu button past the drawer, long link only in the submenu, and a tall drawer that fits.
12. `NRD-587 SCreflow-sweep-17 SCreflow-sweep-18`: a width with the bar gives an empty list; a menu whose script does nothing, and one whose submenu does not unfold, exit 2 with the reason.

Task 1.3:

13. `NRD-587 AC5 AC6 SCci-verify-1 SCci-verify-2`: the 200 % pass, found by its size, has pill, drawer, header, the five widths and the parked skip; the arguments of that pass run on a sample build with `#mobile-menu-btn` outside the pill on `/a/` and a drawer fault on `/b/` name page, width and control, and exit 1.
14. SCci-verify-3: `pnpm check:reflow:dist` on the build exits 0; the duration of the CI step goes in the PR.

SCreflow-sweep-1, SCreflow-sweep-4, SCreflow-sweep-7 and SCreflow-sweep-8 are copied unchanged from the living spec and stay covered by `tests/reflow-sweep.test.js` and `tests/reflow-sweep-options.test.js`.

**Real-browser / e2e checks** (QA, after `pnpm build`):

- `pnpm check:reflow:dist` exits 0 within the limit.
- On a copy of `dist/`, one fault at a time: `#mobile-menu-btn` with a right margin of -40 px; the drawer with `width: 110vw`; the submenu button 20 px wider than its cell. Each gives exit 1 with page, width and control.
- `node scripts/reflow-sweep.mjs --header --pill --json --font browser --text 100 --widths 375,768,1024,1280 --only /`: `pill` in the four rows.
- The header, the panel and the drawer behave as on `develop`.

**ADRs relied on:** 0011 (verify workflow), 0006. No new ADR.

## Risks / Trade-offs

- [The measure turns transitions off, so a fault visible only while the drawer moves is not seen] -> the story asks for the open state.
- [Renaming `.site-header` or the menu ids breaks the sweep] -> it stops with a named reason, never a false pass.
- [Opening the drawer on every page adds time to the CI step] -> with no transitions it is a few frames per visit; the step has 5 minutes and takes 15 s today. Record the new time in the PR.
- [Real-Chrome tests make the unit suite longer] -> one Chrome start per case group: put several faulty pages in one build and run the sweep once per option set.
