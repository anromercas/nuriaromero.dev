# 0011. CI `verify` workflow on GitHub Actions

- Status: Accepted
- Date: 2026-11-13

## Context

Until NRD-6 the repository had no CI: unit tests and the build ran only on developers' machines, and the team-harness auto-merge needs a required status check (`.claude/harness.json`: `ci.workflowFile: ci.yml`, `ci.requiredChecks: ["verify"]`). Production is built by Netlify from `main` only, on a limited credit budget (ADR 0009), so CI must not deploy or trigger builds there.

The toolchain has two version constraints: `pnpm-workspace.yaml` uses `allowBuilds` (pnpm 11 syntax) so `sharp` and `esbuild` can run their install scripts, and the lockfile is `lockfileVersion: '9.0'`.

## Decision

- One workflow, `.github/workflows/ci.yml`, named `CI`, with one job whose id and name are `verify`. It is the single required check.
- Triggers: `pull_request` to `develop`, `push` to `develop` and `main`.
- Steps: checkout, `pnpm/action-setup` (pnpm 11), `actions/setup-node` (Node 24, pnpm store cache), `pnpm install --frozen-lockfile`, `node --test tests/*.test.js`, `pnpm build` (`astro check && astro build`).
- Read-only token (`permissions: contents: read`), no secrets, no deploy, no paid services. The build must pass without optional env vars (Google Places, GA4).
- Toolchain versions are pinned in the workflow only. Files Netlify reads (`.nvmrc`, `.node-version`, `package.json` `packageManager`, `netlify.toml`) are not added by CI work; changing the production build image is the user's decision.
- New checks join the same `verify` job as extra steps rather than new required jobs, so the required-check list stays `["verify"]`.
- Making `verify` required in branch protection is done by the user.

## Consequences

- Every PR to `develop` and every promotion to `main` is verified; a failing test, type error, build error or lockfile drift turns `verify` red.
- Adding a test or a `check-seo-*` step to CI means editing `ci.yml` and `tests/ci-workflow.test.js` together.
- Bumping pnpm or Node means editing the workflow and checking that Netlify's settings match.
- CI and Netlify can diverge in Node version until the user aligns the Netlify setting.

## Evidence

- `.github/workflows/ci.yml`, `tests/ci-workflow.test.js` (NRD-6).
- `pnpm-workspace.yaml` (`allowBuilds`), `pnpm-lock.yaml` (`lockfileVersion: '9.0'`), `package.json` `build` script.
- `.claude/harness.json` `ci` block.

## Amendment (2026-11-19, NRD-311)

Context: with the unit tests before the build, every test case that reads `dist/` (the NRD-306 and NRD-310 font guards, built-page checks) was skipped in CI.

- Step order is now: install, `pnpm build`, `node --test tests/*.test.js`, `pnpm check:seo:dist` (NRD-112 added the last step). One build and one unit-test run per job; the suite runs on the build of the same job.
- `tests/ci-dist-guard.test.js` fails the suite when `CI=true` and `dist/` is not built, so a build-dependent case can never skip silently in CI; locally (no `CI`) it is skipped.
- `ci.yml` and its contract test `tests/ci-workflow.test.js` change in the same commit, made by the subtask that owns `ci.yml` (infra). The contract test pins the step order, so editing either file alone leaves a red commit. This is the only `tests/` file an infra subtask edits.

Evidence: `.github/workflows/ci.yml`, `tests/ci-workflow.test.js`, `tests/ci-dist-guard.test.js`, `openspec/changes/archive/2026-11-19-nuriaromero-311-ci-dist-tests/design.md`.

## Amendment (2026-12-09, NRD-496)

Context: the publish approval guard read labels from the event payload, a snapshot, so re-running a run that failed before `publish-approved` was added failed again and the stale failed `verify` stayed on the head SHA.

- Token permissions are `contents: read` and `pull-requests: read`. Both are read-only; no write scope, no secrets.
- The guard step reads the PR's live labels with `gh api repos/$REPO/issues/$PR_NUMBER/labels` (`GH_TOKEN: github.token`) and exports them as `PR_LABELS`; an API failure aborts the step, so the guard fails closed.

## Amendment (2026-12-14, NRD-553)

Context: text-zoom reflow regressions were caught only when QA ran `scripts/reflow-sweep.mjs` by hand, because the unit tests read source CSS and the sweep needs a real browser. The sweep had no way to leave out the parked pages, so its exit code was never green.

- `verify` gains a last step, `pnpm check:reflow:dist` (`timeout-minutes: 5`), after `pnpm check:seo:dist` and on the build of the same job. Order: install, `pnpm build`, `node --test tests/*.test.js`, `pnpm check:seo:dist`, `pnpm check:reflow:dist`. The job keeps `timeout-minutes: 15` and stays the single required check.
- The browser is the Google Chrome preinstalled in the GitHub `ubuntu-latest` runner image (`google-chrome` on `PATH`, the sweep's Linux default). CI installs no browser, driver or package; if a future image drops Chrome, the step fails with the start-up reason instead of passing.
- With `CI=true` the sweep starts Chrome with `--no-sandbox`, because Ubuntu 24.04 restricts the unprivileged user namespaces Chrome's sandbox needs. Chrome there only loads the job's own build from a `127.0.0.1` server in a throwaway profile, so dropping the sandbox exposes nothing beyond the job.
- The parked pages (PRD section 5) are excluded through `parkedRoutes` in `src/data/seo-intents.ts`, the single list in code, so reopening a parked page puts it under the reflow check by editing one line.

Evidence: `.github/workflows/ci.yml`, `tests/ci-workflow.test.js`, `package.json` `check:reflow:dist`, `scripts/reflow-sweep.mjs`, `openspec/changes/archive/2026-12-14-nuriaromero-553-ci-reflow-text-zoom/design.md`.

## Amendment (2026-12-24, NRD-736)

Context: `verify` ran on every pull request and again on the push after each merge, so each change was tested twice. The owner decided that every project tests each change once.

- Trigger: `pull_request` to `develop` and `main` only. There is no `push` trigger. The `develop` to `main` pull request is what tests the content that gets published.
- The publish approval guard and the Prettier step run only when the base branch is `develop`, as before: on a publishing pull request they would judge again everything already merged.
- Consequence: the head of `develop` has no `verify` run of its own until its pull request to `main` exists. Publishing waits for `verify` on that pull request.

Evidence: `.github/workflows/ci.yml`, `tests/ci-workflow.test.js`.

## Amendment (2026-12-26, NRD-737)

Context: since NRD-736 no `verify` run starts on a push to `develop`, but `ci.mainHealthWorkflow` still named `ci.yml`, so the merge gate `main-healthy` kept reading the last push run (44590a7, green) and always passed.

- `.claude/harness.json` sets `ci.mainHealthWorkflow` to `null` (accepted since team-harness 0.46.0, TH-363): the gate reports "not applicable" and cites no run. The key stays present; without it every merge is refused.
- `verify` is still the required check of every pull request, so a pull request with failing checks is refused as before.
- Consequence: `develop` is not checked after a merge. Two changes that pass on their own and fail together are seen, at the latest, in the `develop` to `main` pull request, which waits for `verify` before publishing.

Evidence: `.claude/harness.json` `ci` block, `tests/ci-workflow.test.js`.
