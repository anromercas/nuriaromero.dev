# Design

## Context

See proposal.md - Why. The drawer ids were right in the NRD-487 delta, which had five scenarios before the drawer ones (6 to 9). NRD-555 then added three scenarios to the first requirement, so in the living spec the drawer scenarios are 9 to 12. Line numbers below are those of `origin/develop` at `47ab949`.

## Goals / Non-Goals

**Goals:** every `SCsite-header-<n>` in the two files names a scenario the test checks; 1 to 12 are all claimed, each from one file.

**Non-Goals:** see proposal.md - Out of scope.

## Decisions

### D1 Fix the titles, not the spec

Ids follow the scenario order of `openspec/specs/site-header/spec.md` as it stands. Renumbering the spec would move the ids of the tests that are already right.

### D2 Title map

| File and line | Now | After | Why |
| --- | --- | --- | --- |
| `header-text-zoom` :51 container and two thresholds | 4 | 4 and 8 | D3 |
| `header-text-zoom` :68 no `md:` display utilities, no new dependency | 4 | 4 | third clause of 4 |
| `header-text-zoom` :95 list and bar button hidden by default | 1 | 1 | menu button state at 200 % |
| `header-text-zoom` :109 768 px at 100 % keeps the menu | 2 | 2 | 768 px at 100 % text |
| `header-text-zoom` :130 the three rules switch together | 3 | 3 | desktop menu or menu button, never a mix |
| `header-text-zoom` :150 booking label wraps | 5 | 5 | drawer booking button |
| `header-text-zoom` :167 `ResizeObserver` closes the drawer | 7 | 10 | switching back closes the drawer |
| `header-text-zoom` :187 observer redone on `astro:page-load` | 8 | 11 | survives a client-side navigation |
| `header-text-zoom` :202 focus trap and Escape | 6 | 9 | Tab, Shift+Tab and Escape |
| `header-text-zoom` :212 focus to the logo | 9 | 12 | focus lands on the logo |
| `header-text-zoom` :223 scrollbar gutter | 6 | no id | D4 |
| `header-zoom-gap` :42 bands meet at 1024 px | 6 | 6 | fractional width |
| `header-zoom-gap` :59 20 px scrollbar | 7 | 7 | 20 px scrollbar |
| `header-zoom-gap` :76 `px-3` and `lg:px-3` | 8 | no id | D4 |

Only the id prefix of a title changes; the words after it stay as they are.

### D3 The threshold test also claims scenario 8

Once :76 stops claiming 8, no test would. The test at :51 pins `43.1rem` and `46rem`, the thresholds that keep a shown menu inside the bar, and NRD-588 D3 kept those pins as that guard. It is the only one of the 14 tests that fails when a threshold is lowered, so its title starts `SCsite-header-4 SCsite-header-8`. It is a source check: the browser measure of the bar is the `--pill` pass of `check:reflow:dist`.

### D4 Two tests keep no site-header id

The scrollbar gutter test (:223) checks a rule no scenario states, so it starts with `NRD-487 criterion 5 and NRD-487 criterion 6`. The padding test (`header-zoom-gap` :76) checks part of scenario 4, but `header-text-zoom.test.js` already claims 4 with different assertions, and AC1 allows an id in two files only when both check the same. AC2 accepts no id in that case, so it starts with `NRD-555 criterion 4`.

### D5 AC1 is checked with a command over the whole tests folder

`story-trace.mjs` reads only the scenarios of the story's own change and the test files its branch changes, so on `develop` it reads no test file and can never list `site-header` 1 to 12. The command in the Test plan looks for the same ids across `tests/`. On the story branch, `story-trace.mjs NRD-555` also lists 1 to 8 with their files, because that delta has the first requirement in the living order.

## Files

- modify `tests/header-text-zoom.test.js` (app): six titles, :51, :167, :187, :202, :212, :223.
- modify `tests/header-zoom-gap.test.js` (app): one title, :76.

## Interfaces

None.

## Data

None.

## Test plan (TDD order)

No new test: AC3 fixes the number of tests. RED and GREEN come from this command, run before and after the edit:

```sh
rg -o --no-line-number 'SCsite-header-\d+' tests | sort -uV
```

1. RED (AC1, AC2): today 6, 7 and 8 appear in both files, and 10, 11 and 12 in none.
2. GREEN (AC1, AC2): exactly twelve lines, 6 and 7 from `tests/header-zoom-gap.test.js` and the other ten from `tests/header-text-zoom.test.js`.
3. AC3: `git diff --stat origin/develop -- tests` shows 7 insertions and 7 deletions, all of them `test("` lines; `node --test tests/header-text-zoom.test.js tests/header-zoom-gap.test.js` reports 14 passing tests, as before; `node --test tests/*.test.js` passes with the same total as `origin/develop`.

`story-trace.mjs NRD-607` will report AC1 to AC3 as `missing`. That is expected: `tests/nrd-588-header-reflow-ci.test.js` forbids loose `AC<n>` ids in these two files, and AC3 forbids a new test. The three checks above are the evidence.

## Real-browser / e2e checks

None: nothing in the built site changes.

## ADRs

0006 (node:test and TDD). No new ADR.

## Risks / Trade-offs

- [A scenario added later before the last one shifts the ids again, as NRD-555 did] → append new `site-header` scenarios at the end of the spec, or update the titles in the same story.
- [The padding test no longer leads to scenario 4] → its title keeps `NRD-555 criterion 4`, and AC2 accepts it.
