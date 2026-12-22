## Context

See proposal.md - Why. The rules live in `src/components/Header.astro:295-327`, `src/components/seo-local/SeoLocalProcess.astro:95-110` and `src/layouts/BlogPostLayout.astro:380-442`. Astro publishes them minified in shared `dist/_astro/*.css` files that each page links.

`tests/helpers/chrome-page.mjs` (NRD-631) already serves `dist/` and drives the installed Chrome with Node built-ins, and CI runs the unit suite after the build with Chrome on the runner (`ci-verify`, ADR 0011).

The whole approach was prototyped on a build of this branch with Chrome 159: 28 pages with the header, 6 with byline links and 5 posts with tables pass, and all 23 altered builds of the test plan are caught, in 13 s.

## Goals / Non-Goals

**Goals:**

- Judge the result of the cascade, so a rule that is present but overridden also fails.
- Prove each check can fail, with the same function that checks the real build.

**Non-Goals:**

- A general CSS parser or a visual regression tool.
- Replacing the source-text tests, which still run without a build.

## Decisions

### D1 Measure computed styles in Chrome, not the CSS text

"Not overridden by another rule" and "the CSS that page loads" are questions about the cascade. Text matching would need selector matching, specificity and at-rule evaluation written by hand, and the only parser in `node_modules` (`postcss`) is not a declared dependency. Chrome answers them, and the helper and the CI browser already exist.

### D2 Altered builds are rewritten while served

The server in `chrome-page.mjs` passes every `.html` and `.css` body through a replaceable function, identity by default. A test sets it to drop or change one rule and runs the same check on one page. `dist/` is never touched, one Chrome serves all the cases of a test, and responses carry `cache-control: no-store` so a case never sees the CSS of the previous one. Each case asserts that its rewrite changed at least one body; a pattern that no longer matches the build must fail, not pass unnoticed.

### D3 Checks return findings, and pages are found by their markup

Each check takes the page driver and a list of routes, keeps the routes whose served HTML has the markup (`header.site-header`, `.byline a`, `.table-scroll`), and returns `{ pages, findings }`. No matching route is itself a finding. The real-build tests pass every `.html` file of `dist/` and expect no findings; the altered-build tests expect findings that start with the rule name. A page without the markup, such as a client report without the header, is not an affected page.

### D4 The header is measured in a frame with CSS zoom 2

A Chrome window only takes whole-pixel widths, so a band cut with `max-width: 1023px` looks right at 1023 and 1024 px. An `iframe` with `zoom: 2` has a real 1023.5 px viewport: `matchMedia('(width: 1023.5px)')` matches there. One load per page and a resize per probe cover 767.5 (menu button), 768, 1023, 1023.5 and 1024 px (menu and «Reservar»). Each probe also asserts that the frame has the width it asked for.

For the header width condition, the frame's root font is set to 20 px. The header has 0.25rem of padding per side in this band, so frames of 870 and 874 px give content boxes of 43.0rem and 43.2rem: menu button in the first, menu in the second. The threshold is a constant of the check because the requirement of `site-header` states it.

### D5 Hover is forced on the link and its byline, and every property is compared

`CSS.forcePseudoState` sets `hover` on `.byline` and on `.byline a`, which avoids a real pointer that the consent notice could cover. All computed properties are compared at rest and on hover. A change is allowed only when the value was the link colour before and is the link colour after, which covers `color` and the properties that follow `currentcolor`. The colour must change, and `text-decoration-line` must be `underline` in both states.

### D6 The table hint is checked by what it draws while scrolling

For each `.table-scroll` at 375 px, the check finds the running `table-scroll-hint` animation and requires its timeline source to be the element itself and its axis `inline`. Then it narrows the element to 100 px, so every table overflows, and reads `box-shadow` at the start, middle and end: right, both, left. This catches a missing animation, missing keyframes, a timeline reset by a later `animation`, another scroller, and an override of either property.

It repeats this with `forced-colors: active` emulated and `focus-visible` forced: the bars have the resolved `CanvasText` colour, the container has `forced-color-adjust: none` and its table `auto`, and the outline is solid with the resolved `Highlight` colour. System colours are resolved in the page, never written as literals, because they differ between macOS and the Linux runner.

### D7 Ids only in the new test file

`story-trace.mjs` counts an id in any test file the branch adds or changes. So the older tests that carry ids of other stories are not edited, and the helpers carry none. The new test file checks both helpers with `looseIdFindings` from `tests/helpers/reflow-name-guard.js`.

**Files**

All in layer `app`:

- create `tests/helpers/published-css.mjs`: the gate, route listing and the three checks.
- create `tests/nrd-606-published-css.test.js`: the only file with this story's ids.
- modify `tests/helpers/chrome-page.mjs`: `serve(root, rewrite)`, `no-store`, and `send` and `setRewrite` in the callback object.
- `docs/adr/0006-testing-node-test-and-tdd.md` and `docs/adr/README.md`: amendment, already written with this design.

Not modified: `tests/header-zoom-gap.test.js`, `tests/nrd-578-process-byline-links.test.js`, `tests/nrd-623-table-scroll-hint.test.js`, `tests/nrd-631-consent-zoom-render.test.js`, `src/**`, `package.json`, `.github/workflows/ci.yml`.

**Interfaces**

```js
// tests/helpers/chrome-page.mjs
withChromePage(distDir, async ({ open, evaluate, click, send, setRewrite }) => {});
// send(method, params): raw CDP call on the page
// setRewrite((body, ext) => body): applied to .html and .css responses

// tests/helpers/published-css.mjs
buildGate({ built, chrome, ci }); // { skip: false | string, ready: boolean }
builtRoutes(distDir); // ["/", "/404.html", "/blog/", ...] from every .html file
pagesWith(page, routes, selector); // routes whose served HTML has the selector
checkHeaderBand(page, routes); // { pages: string[], findings: string[] }
checkBylineHover(page, routes);
checkTableHint(page, routes);
```

Finding prefixes: `header rule from 768 px and below 1024 px`, `process byline links`, `table scroll hint`, each followed by the page and what was measured. With no page: `<prefix>: no built page to check`.

**Data**

None.

**Test plan (TDD order)**

All in `tests/nrd-606-published-css.test.js`. For each check, write its tests first and see the altered-build and no-page tests fail against a stub that returns no findings. Titles start with `NRD-606`.

1. SCci-verify-8: `buildGate` skips with a reason when the build or Chrome is missing and `ci` is false, and does not skip when `ci` is true. The browser tests use it and assert `ready`, as NRD-631 does.
2. AC5, SCci-verify-9: `looseIdFindings` is empty for the two helpers.
3. AC1, AC8, SCci-verify-1: `checkHeaderBand` on every built route has pages and no findings.
4. AC2, SCci-verify-2: on `/contacto/`, one case each for the band without the menu, without «Reservar», without the hidden button, ending at `width < 1023px`, ending at `max-width: 1023px`, starting at 767 px and at 800 px, with `40rem` and `46rem`, and with the band gone.
5. AC3, AC8, SCci-verify-3: `checkBylineHover` on every built route.
6. AC4, SCci-verify-4: on `/seo-local-sevilla/`, `text-decoration: none` in the hover rule, and a later global `a:hover` with `!important`. One more case, a changed `font-weight`, covers "only the colour".
7. AC6, AC8, SCci-verify-5: `checkTableHint` on every built route.
8. AC7, SCci-verify-6: on the first post with a table, cases for the `animation` removed, the keyframes removed, `animation-timeline` before `animation`, `scroll(root block)`, an `animation: none !important` and a `box-shadow: none !important` from another rule, and in forced colours the loss of `CanvasText`, of `forced-color-adjust: none`, of `auto` on the table and of `Highlight`.
9. AC8, SCci-verify-7: each check returns its no-page finding for a route list without its markup.

Rewrites match the minified CSS, where the custom property keeps its space (`--table-hint: CanvasText`) and scoped selectors carry `[data-astro-cid-...]`. Fixtures: none, the build of the job is the fixture.

**Real-browser / e2e checks**

The suite itself runs in Chrome, so there is no manual page check. QA, on a fresh `pnpm build`:

- runs `CI=true node --test tests/*.test.js` and sees no skipped case;
- edits one rule in a copy of the build or in `Header.astro`, rebuilds, and sees the suite fail naming the header rule;
- runs `story-trace.mjs NRD-606` and sees the criteria claimed only by `tests/nrd-606-published-css.test.js`.

**ADRs**

0006 (amended here), 0011 (one job, Chrome of the runner image, no new dependency).

## Risks / Trade-offs

- [About 13 s more in the unit suite with a build and Chrome] -> One Chrome per test and one page per altered build. The CI job has a 15-minute limit.
- [A stale local `dist/` fails the suite] -> Same as the other `dist/` cases: rebuild. The findings name the rule and the page.
- [A future hover transition would be read half way] -> The links have no transition today. If one is added, the check must wait for it to end.
- [Chrome changes how `zoom` affects a frame's viewport] -> Each probe asserts the frame width, so the check fails with that reason and never passes without measuring.
