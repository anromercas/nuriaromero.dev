# 0006. Testing with node:test and TDD

- Status: Accepted (retroactive)
- Date: 2026-11-12

## Context

The site has little runtime logic; most regressions are copy, data, markup structure or SEO signals. A test runner dependency would add weight for little gain, and there is no browser test harness.

## Decision

- Unit tests use Node's built-in `node:test` and `node:assert/strict`, in `tests/*.test.js` (ES modules), run with `node --test tests/*.test.js`. No Jest/Vitest.
- Tests assert on source files (`src/data`, pages, components, read with `readFile`) and on pure client logic exported for injection (for example `createConsentController({ storage, gtag, appendScript, measurementId })`).
- Assertions on the rendered site live in `scripts/check-seo-*.mjs` against `dist/` (ADR 0005).
- TDD: a behavior change starts with a failing test, then the change. The pre-commit gate is the unit suite; pre-ship adds `pnpm build` (typecheck + build).
- What only a real browser shows (mobile menu, consent banner, form states, 375 px layout, focus) is checked manually by QA, not unit tested.

## Consequences

- No test dependency to maintain; tests are fast (about 60 ms for 63 tests at adoption).
- Source-text assertions are brittle to refactors; prefer asserting on exported data or pure functions when the code allows it.
- Client scripts that hold logic should export a factory with injected browser APIs so they can be tested in Node.

## Evidence

- `tests/*.test.js` (12 files at adoption, for example `tests/seo-meta-titles.test.js`, `tests/analytics-consent.test.js`).
- `src/scripts/analytics-consent.js` (`createConsentController` with injected dependencies).
- `.claude/harness.json` `commands.unitTest`, `commands.preCommit`, `commands.preShip`, `process.tdd: true`; `CLAUDE.md` ("Los cambios de comportamiento van con su test en `tests/`").

## Amendment (2026-12-22, NRD-606)

Context: tests that read source CSS as text stay green when the build loses a rule or another rule overrides it. NRD-631 added `tests/helpers/chrome-page.mjs`, which drives the installed Chrome over the built `dist/`, and CI runs the unit suite after the build on a runner that has Chrome (ADR 0011).

- A test that depends on the cascade, on layout or on what is drawn measures the built page in Chrome through `tests/helpers/chrome-page.mjs`. Source-text tests stay for what the source itself must say.
- These tests skip with a reason on a local run without `dist/` or Chrome, and fail when `CI` is `true`. They add no test dependency.
- A check of the published site proves it can fail: the same function runs on a build altered while it is served, never on edited files in `dist/`.
- Browser checks that need judgement stay with QA.

Evidence: `tests/helpers/chrome-page.mjs`, `tests/nrd-631-consent-zoom-render.test.js`, `openspec/changes/archive/2026-12-23-nuriaromero-606-published-css-tests/design.md`.
