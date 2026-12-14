## Context

`scripts/reflow-sweep.mjs` (NRD-478, NRD-487, NRD-488) serves a build over `node:http`, drives the installed Chrome over CDP and measures each page with the text at 200 %. Pure helpers live in `scripts/lib/reflow-sweep.mjs` (`parseArgs`, `listPages`, `chromePath`, `summarize`, `formatTable`, `UsageError`) and are tested in `tests/reflow-sweep.test.js`.

On `origin/develop`:

- The text size is fixed: `measureScript(rootFont)` writes `document.documentElement.style.fontSize = "200%"` (`scripts/reflow-sweep.mjs:142-143`), or `Page.setFontSizes { standard: 32 }` with `--font browser` (`:235-241`). `200%` replaces the site root (`html { font-size: 106.25% }`, `src/layouts/Layout.astro:104`), so the root method gives 32 px, not the 34 px a visitor with a 32 px browser default gets.
- `HEADER_MEASURE` (`:160-194`) measures `header a, header button, header img` and the opened `#servicios-menu a` against the viewport only.
- The usage line lives as a literal in `main()` (`:203`); `parseArgs` throws `UsageError("unknown flag --help")` (`scripts/lib/reflow-sweep.mjs:45`).
- The header pill is the `<nav>` inside `<header>` (`src/components/Header.astro:50`, `rounded-full`). At 320 and 375 px the bar button «Reservar» is `display: none` (`Header.astro:290-292`), so the pill renders the logo and the menu button there.

## Goals / Non-Goals

**Goals:** help from one option table; header and page sweeps at 125, 150 and 175 % with the size a visitor really sees; an opt-in pill check that ignores the «Servicios» panel; every run without the new options unchanged.

**Non-Goals:** changing the legacy 200 % root method or running the sweep in CI (NRD-553); changing the header; renaming other stories' test ids (NRD-562).

## Decisions

### D1 One option table drives the help and the usage line

`scripts/lib/reflow-sweep.mjs` exports `OPTIONS` (one entry per flag: `flag`, `value` placeholder or `null`, `help` text), `usageLine()` (the `Usage: node scripts/reflow-sweep.mjs [...]` synopsis built from `OPTIONS`) and `helpText()` (`usageLine()` plus one line per entry). `main()` prints `helpText()` for help and uses `usageLine()` in the usage error, so the literal at `scripts/reflow-sweep.mjs:203` disappears and the two cannot drift.

### D2 Help wins and exits before any I/O

`parseArgs` first checks for `--help` or `-h` anywhere in `argv` and returns the defaults with `help: true`, ignoring the other flags (an unknown flag next to `--help` still shows the help). `main()` prints `helpText()` with `console.log` and returns with exit code 0 before `existsSync(args.dist)`, `listPages` and `chromePath`, so no build or Chrome is needed.

### D3 `--text` is a closed set; 200 keeps the legacy method

`--text` accepts `125`, `150`, `175` and `200` (default `200`); anything else is a `UsageError`. A pure `fontPlan({ font, text })` returns one of: `{ kind: "root-legacy" }` (root, 200: the literal `"200%"` exactly as today), `{ kind: "root-scaled", factor }` (root, 125-175), `{ kind: "browser", standardPx: 16 * text / 100 }` (browser, any size: 32 px at 200 as today). Keeping `"200%"` for the default is what AC4 requires; aligning it with the site root is NRD-553's decision.

### D4 The scaled root reads the page's own computed root

For `root-scaled` the measure script reads `parseFloat(getComputedStyle(document.documentElement).fontSize)` before changing it and sets `fontSize = base * factor + "px"`. With the site root of 17 px this gives 21.25, 25.5 and 29.75 px, the sizes a visitor gets with a browser default of 20, 24 or 28 px (AC7), and it follows the root automatically if `Layout.astro` changes it. A pure `rootFontStatement(plan)` returns the JavaScript line (empty for `browser`), so the three cases are unit-tested without Chrome.

### D5 The pill check is a separate measure with a pure verdict

`--pill` adds `PILL_MEASURE`, a new script evaluated after `HEADER_MEASURE`, so `HEADER_MEASURE` and `headerOffenders` stay byte-identical (AC4). `PILL_MEASURE` opens the «Servicios» dropdown when its button is rendered (same trigger rule as `HEADER_MEASURE`), returns `{ pill, controls }` (the `header nav` border box, and every rendered `header a, header button, header img` with `selector`, `text`, its four edges and `inDropdown: !!el.closest("#servicios-menu")`), then closes it. A pure `pillOffenders(pill, controls)` drops `inDropdown` controls and keeps those that pass any pill edge by more than 0.5 px, returning `{ selector, text, left, right }`. A missing pill (`pill: null`) throws `header pill not found on <path>` (exit 2): every page uses `Layout.astro` and its header.

### D6 `--pill` is explicit about needing `--header`

`--pill` without `--header` is a `UsageError` ("--pill needs --header") rather than switching the header sweep on, so the header width defaults (`768, 1024, 1280`) keep one trigger. Narrow widths are reached with `--widths 320,375`; the rendered-control rule measures whatever the pill shows at that width (AC6).

### D7 New fields appear only when asked for

`summarize` marks `overflow` also when `pillOffenders` is non-empty; `formatTable` prints `    pill <selector> "<text>"  left=<l> right=<r>` lines after the header lines when a row overflows. Rows get `pillOffenders` only with `--pill`, so the JSON shape and the printed lines of every other run are unchanged.

### D8 New tests in their own file

New cases go to `tests/reflow-sweep-options.test.js`; `tests/reflow-sweep.test.js` changes only the two `deepEqual` default shapes (`help: false`, `text: 200`, `pill: false`), adding no `AC`/`SC` ids. This keeps this story's ids out of the file NRD-562 cleans up, and keeps NRD-562's trace from reading this story's tests.

## Files

- `scripts/lib/reflow-sweep.mjs` (app): add `OPTIONS`, `usageLine`, `helpText`, `fontPlan`, `rootFontStatement`, `pillOffenders`; `parseArgs` gains `help`, `text`, `pill`; `summarize` and `formatTable` handle `pillOffenders`.
- `scripts/reflow-sweep.mjs` (app): help early exit, usage line from `usageLine()`, `measureScript(plan)` using `rootFontStatement`, `Page.setFontSizes` with `plan.standardPx`, `PILL_MEASURE` and `row.pillOffenders`; update the header comment (no longer "200 %" only).
- `tests/reflow-sweep-options.test.js` (app, new): unit tests of the helpers and a spawned `--help` run.
- `tests/reflow-sweep.test.js` (app): the two default-shape objects gain `help: false, text: 200, pill: false`.

## Interfaces

```js
export const OPTIONS: Array<{ flag: string, value: string | null, help: string }>
export function usageLine(): string           // "Usage: node scripts/reflow-sweep.mjs [--dist dir] ... [--help]"
export function helpText(): string            // usageLine() + "\n" + one "  <flag> <value>  <help>" line per option
export function parseArgs(argv: string[]): {
  dist: string, widths: number[], json: boolean, only: string[],
  header: boolean, font: "root" | "browser", text: 125 | 150 | 175 | 200, pill: boolean, help: boolean,
}
export function fontPlan(args: { font: "root" | "browser", text: number }):
  | { kind: "root-legacy" } | { kind: "root-scaled", factor: number } | { kind: "browser", standardPx: number }
export function rootFontStatement(plan): string  // JS statement for the measure script, "" for browser
export function pillOffenders(
  pill: { left: number, right: number, top: number, bottom: number },
  controls: Array<{ selector: string, text: string, left: number, right: number, top: number, bottom: number, inDropdown: boolean }>,
): Array<{ selector: string, text: string, left: number, right: number }>
```

## Data

None: no storage, settings or schema. Output gains `pillOffenders` only with `--pill`.

## Test plan (TDD order)

Task 1.1, RED first in `tests/reflow-sweep-options.test.js` (pure helpers, no Chrome):

1. AC1, SCreflow-sweep-18, SCreflow-sweep-19: `parseArgs(["--help"])` and `parseArgs(["-h"])` return `help: true`, also next to an unknown flag; `helpText()` names every `OPTIONS` flag, and `usageLine()` is its first line and names every flag.
2. AC7, SCreflow-sweep-8, SCreflow-sweep-9: `parseArgs` reads `--text 125|150|175|200`; `fontPlan` gives `root-scaled` with factors 1.25/1.5/1.75, `browser` with 20/24/28/32 px; `rootFontStatement` for `root-scaled` reads the computed root and multiplies it (evaluate the statement against a stub `document`/`getComputedStyle` returning `17px`: 21.25px, 25.5px, 29.75px).
3. AC4, SCreflow-sweep-11, SCreflow-sweep-12: default `text` is 200 and `fontPlan` gives `root-legacy`, whose statement is exactly `document.documentElement.style.fontSize = "200%";`; `--text 120`, `--text abc` and `--text` alone throw `UsageError`.
4. AC3, SCreflow-sweep-13: `pillOffenders` returns a control whose right edge passes the pill by 10 px, with selector and text; `summarize` marks the row as overflow (exit 1) and `formatTable` prints a `pill` line naming it.
5. AC5, SCreflow-sweep-14: a control with `inDropdown: true` far below the pill is not returned.
6. AC6, SCreflow-sweep-15: controls of the 320/375 px pill (logo image, menu button) inside the pill give no offender; a menu button 4 px past the pill's right edge is returned.
7. AC4, SCreflow-sweep-16, SCreflow-sweep-17: a row without `pillOffenders` keeps the keys and printed lines of today; `--pill` without `--header` throws `UsageError`, with `--header` it sets `pill: true`.
8. Update the two default shapes in `tests/reflow-sweep.test.js`; every existing case stays green.

Task 1.2, RED first:

9. AC1, SCreflow-sweep-18: spawn `process.execPath scripts/reflow-sweep.mjs --help` and `-h` with `cwd` a `mktemp` directory with no `dist/` and `CHROME_PATH=/nonexistent`: exit 0, empty stderr, stdout equals `helpText()`.
10. AC1, SCreflow-sweep-19: spawn with `--nope`: exit 2 and stderr contains `usageLine()`; the source of `scripts/reflow-sweep.mjs` has no `Usage:` literal.
11. AC2, AC4, SCreflow-sweep-10, SCreflow-sweep-4: source checks that `scripts/reflow-sweep.mjs` builds the measure from `rootFontStatement(fontPlan(args))`, passes `standardPx` to `Page.setFontSizes`, evaluates `PILL_MEASURE` only when `args.pill`, and still imports only `node:` and relative modules.
12. AC3, SCreflow-sweep-20, SCreflow-sweep-21, SCreflow-sweep-22, SCreflow-sweep-23 (added after implementation for decisions the tests made): `pillOffenders` rounds fractional edges, a control 0.5 px past the pill is not returned and one 1 px past is, the `pill` line shape of `formatTable`, and a source check that the pill measure labels controls with the same `label` rule as `HEADER_MEASURE`.

Then `node --test tests/*.test.js` and the real-browser checks below.

## Real-browser / e2e checks

- After `pnpm build`: `node scripts/reflow-sweep.mjs --help` and `-h` print the help and exit 0 without Chrome.
- `node scripts/reflow-sweep.mjs --only /` and `node scripts/reflow-sweep.mjs --header --only /` give the same rows and exit code as on `origin/develop` (AC4); compare the `--json` outputs of both builds.
- `node scripts/reflow-sweep.mjs --header --text 125` (150, 175), with `--font root` and `--font browser`, report every width (AC2); in DevTools, the root font is 21.25/25.5/29.75 px with the root method.
- `node scripts/reflow-sweep.mjs --header --pill --widths 320,375,768,1024,1280 --text 150 --only /` lists no «Servicios» link as a pill offender (AC5), and at 320/375 px measures the logo and the menu button (AC6).
- Force an offender: run with `--header --pill` on a scratch build where `.header-bar-cta` gets `margin-left: 400px` at 1280 px; the row is marked and names the button as `a.inline-flex "Reservar"`, the label rule of SCreflow-sweep-23 (AC3). Do not commit the scratch change.

## ADRs

None new. Relies on ADR 0006 (node:test and TDD) and the sweep's "no dependency, not in CI" rule in `reflow-sweep`.

## Risks / Trade-offs

- [Trade-off] The default 200 % root method keeps ignoring the site root (32 px instead of 34 px), so 175 % with the root method (29.75 px) and 200 % (32 px) are closer than a visitor's 175 % and 200 %. Kept for AC4; NRD-553 decides the CI size.
- [Risk] `pillOffenders` checks all four edges; a future header that lets a control grow taller than the pill would be flagged. That is intended: a control outside the pill is a defect.
- [Risk] The trace of this story also reads `tests/reflow-sweep.test.js` (changed for the default shapes), which still carries bare ids of NRD-478, NRD-487 and NRD-488 until NRD-562 lands; every criterion here has its own test in the new file, so the claims are not the only evidence.
- [Trade-off] `--text` is a closed set (125-200): other sizes need a new value in `OPTIONS` and `fontPlan`.
