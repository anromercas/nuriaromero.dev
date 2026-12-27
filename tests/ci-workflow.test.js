import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const readSource = (path) =>
  readFile(new URL(`../${path}`, import.meta.url), "utf8");

const workflowPath = ".github/workflows/ci.yml";

test("CI workflow file exists and is named CI", async () => {
  const yml = await readSource(workflowPath);
  assert.match(yml, /^name: CI$/m);
});

test("NRD-736 runs only on pull requests, to develop and to main, so each change is tested once", async () => {
  const yml = await readSource(workflowPath);
  assert.match(yml, /pull_request:\s*\n\s+branches: \[develop, main\]/);
  const triggers = yml.match(/^on:\n((?: {2,}.*\n)+)/m)?.[1];
  assert.ok(triggers, "missing top-level `on:` block");
  assert.deepEqual(triggers.match(/^ {2}\S+:/gm), ["  pull_request:"]);
});

test("defines the verify job on ubuntu-latest", async () => {
  const yml = await readSource(workflowPath);
  assert.match(yml, /^jobs:\s*\n\s+verify:/m);
  assert.match(yml, /^\s+name: verify$/m);
  assert.match(yml, /^\s+runs-on: ubuntu-latest$/m);
});

test("SCci-verify-4 verify steps run in the required order", async () => {
  const yml = await readSource(workflowPath);
  const markers = [
    "actions/checkout@v4",
    "pnpm/action-setup@v4",
    "version: 11",
    "actions/setup-node@v4",
    "node-version: 24",
    "cache: pnpm",
    "pnpm install --frozen-lockfile",
    "pnpm build",
    "node --test tests/*.test.js",
    "pnpm check:seo:dist",
    "pnpm check:reflow:dist",
  ];
  const positions = markers.map((marker) => {
    const index = yml.indexOf(marker);
    assert.notEqual(index, -1, `missing step marker: ${marker}`);
    return index;
  });
  const sorted = [...positions].sort((a, b) => a - b);
  assert.deepEqual(positions, sorted, "steps are out of order");
});

test("SCci-verify-1 SCci-verify-3 runs the unit tests once, after the single build", async () => {
  const yml = await readSource(workflowPath);
  const builds = yml.match(/^\s+(?:- )?run: pnpm build$/gm) ?? [];
  const tests = yml.match(/^\s+(?:- )?run: node --test\b.*$/gm) ?? [];
  assert.equal(builds.length, 1, "expected exactly one `pnpm build` step");
  assert.equal(tests.length, 1, "expected exactly one `node --test` step");
  assert.ok(
    yml.indexOf("run: node --test tests/*.test.js") >
      yml.indexOf("run: pnpm build"),
    "unit tests must run after pnpm build so dist/ cases execute (NRD-311)",
  );
});

test("SCci-verify-2 runs the SEO build checks once, right after the build", async () => {
  const yml = await readSource(workflowPath);
  const checks = yml.match(/^\s+run: pnpm check:seo:dist$/gm) ?? [];
  assert.equal(
    checks.length,
    1,
    "expected exactly one `run: pnpm check:seo:dist` step",
  );
  const build = yml.indexOf("run: pnpm build");
  assert.notEqual(build, -1, "missing `run: pnpm build` step");
  assert.ok(
    yml.indexOf("run: pnpm check:seo:dist") > build,
    "pnpm check:seo:dist must run after pnpm build",
  );
});

test("token permissions are read-only (NRD-496: pull-requests read for live labels)", async () => {
  const yml = await readSource(workflowPath);
  const perms = yml.match(/^permissions:\n((?: {2,}.*\n)+)/m)?.[1];
  assert.ok(perms, "missing top-level `permissions:` block");
  assert.deepEqual(
    perms
      .trim()
      .split("\n")
      .map((l) => l.trim()),
    ["contents: read", "pull-requests: read"],
  );
  assert.doesNotMatch(perms, /write/, "no write scope");
});

test("does not reference secrets, netlify or deploy", async () => {
  const yml = await readSource(workflowPath);
  assert.doesNotMatch(yml, /secrets\./i);
  assert.doesNotMatch(yml, /netlify/i);
  assert.doesNotMatch(yml, /deploy/i);
});

test("pull_request types include labeled and unlabeled (NRD-370)", async () => {
  const yml = await readSource(workflowPath);
  assert.match(
    yml,
    /pull_request:\s*\n\s+branches: \[develop, main\]\s*\n\s+types: \[opened, synchronize, reopened, labeled, unlabeled\]/,
  );
});

test("checkout fetches full history for the merge base (NRD-370)", async () => {
  const yml = await readSource(workflowPath);
  assert.match(yml, /actions\/checkout@v4\s*\n\s+with:\s*\n\s+fetch-depth: 0/);
});

test("publish approval guard runs on pull requests only, with env inputs and live labels (NRD-370, NRD-496)", async () => {
  const yml = await readSource(workflowPath);
  const step = yml.match(
    /- name: Publish approval guard\n((?: {8,}.*\n)+)/,
  )?.[1];
  assert.ok(step, "missing `Publish approval guard` step");
  assert.match(step, /if: github\.base_ref == 'develop'/);
  assert.match(
    step,
    /BASE_SHA: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/,
  );
  assert.match(
    step,
    /HEAD_SHA: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/,
  );
  assert.match(step, /GH_TOKEN: \$\{\{ github\.token \}\}/);
  assert.match(
    step,
    /PR_NUMBER: \$\{\{ github\.event\.pull_request\.number \}\}/,
  );
  assert.match(step, /REPO: \$\{\{ github\.repository \}\}/);
  assert.doesNotMatch(
    step,
    /github\.event\.pull_request\.labels/,
    "labels come from the API, not the event payload snapshot (NRD-496)",
  );
  const run = step.slice(step.indexOf("run:"));
  assert.doesNotMatch(run, /\$\{\{/, "no expression interpolation in run");
  assert.match(run, /set -euo pipefail/, "API failure must fail closed");
  assert.match(
    run,
    /gh api "repos\/\$REPO\/issues\/\$PR_NUMBER\/labels" --paginate/,
  );
  assert.match(run, /export PR_LABELS=/);
  assert.ok(
    run.indexOf("export PR_LABELS=") <
      run.indexOf("check-publish-approval.mjs"),
    "PR_LABELS is exported before the guard runs",
  );
});

test("publish approval guard runs the trusted BASE copy, not the PR head (NRD-370)", async () => {
  const yml = await readSource(workflowPath);
  const step = yml.match(
    /- name: Publish approval guard\n((?: {8,}.*\n)+)/,
  )?.[1];
  assert.ok(step, "missing `Publish approval guard` step");
  const run = step.slice(step.indexOf("run:"));
  assert.match(run, /git archive "\$BASE_SHA" scripts/);
  assert.match(run, /RUNNER_TEMP/);
  assert.match(run, /node "\$guard\/scripts\/check-publish-approval\.mjs"/);
  assert.match(
    run,
    /git cat-file -e "\$BASE_SHA:scripts\/check-publish-approval\.mjs"/,
  );
  assert.match(run, /bootstrap/i, "bootstrap fallback must be explained");
  assert.match(run, /node scripts\/check-publish-approval\.mjs/);
});

test("publish approval guard runs before install and the build (NRD-370)", async () => {
  const yml = await readSource(workflowPath);
  const guard = yml.indexOf("- name: Publish approval guard");
  assert.ok(guard > yml.indexOf("actions/setup-node@v4"));
  assert.ok(guard < yml.indexOf("pnpm install --frozen-lockfile"));
  assert.ok(guard < yml.indexOf("run: pnpm build"));
});

test("bootstrap fallback fails closed once the base workflow has the guard (NRD-370)", async () => {
  const yml = await readSource(workflowPath);
  const step = yml.match(
    /- name: Publish approval guard\n((?: {8,}.*\n)+)/,
  )?.[1];
  assert.ok(step, "missing `Publish approval guard` step");
  const run = step.slice(step.indexOf("run:"));
  assert.match(
    run,
    /git show "\$BASE_SHA:\.github\/workflows\/ci\.yml" \| grep -q check-publish-approval/,
  );
  assert.match(run, /exit 1/);
  assert.ok(
    run.indexOf("exit 1") <
      run.lastIndexOf("node scripts/check-publish-approval.mjs"),
    "fail-closed branch must precede the head-copy fallback",
  );
});

test("guard comment does not overclaim protection (NRD-370)", async () => {
  const yml = await readSource(workflowPath);
  assert.match(yml, /can still edit this workflow/);
  assert.match(yml, /CODEOWNERS/);
  assert.doesNotMatch(yml, /cannot rewrite the guard that judges it/);
});

test("NRD-553 SCci-verify-5 SCci-verify-11 AC7 runs the reflow check once, after the SEO checks, with its own 5 minute timeout", async () => {
  const yml = await readSource(workflowPath);
  const runs = yml.match(/^\s+run: pnpm check:reflow:dist$/gm) ?? [];
  assert.equal(
    runs.length,
    1,
    "expected exactly one `run: pnpm check:reflow:dist` step",
  );
  assert.ok(
    yml.indexOf("run: pnpm check:reflow:dist") >
      yml.indexOf("run: pnpm check:seo:dist"),
    "the reflow check must run after the SEO checks",
  );
  const step = yml.match(
    /- name: Reflow and header bar\n((?: {8,}.*\n?)+)/,
  )?.[1];
  assert.ok(step, "missing `Reflow and header bar` step");
  assert.match(step, /^\s+timeout-minutes: 5$/m);
  assert.match(step, /^\s+run: pnpm check:reflow:dist$/m);
  assert.match(yml, /^\s{4}timeout-minutes: 15$/m, "job keeps 15 minutes");
});

test("NRD-553 AC4 SCci-verify-13 installs no browser in CI: no apt-get, setup-chrome, browser-actions or npx", async () => {
  const yml = await readSource(workflowPath);
  assert.doesNotMatch(yml, /apt-get/);
  assert.doesNotMatch(yml, /setup-chrome|browser-actions/);
  assert.doesNotMatch(yml, /\bnpx\b/);
  assert.match(yml, /^\s+runs-on: ubuntu-latest$/m);
});

test("NRD-541 Prettier step runs once, on pull requests only, with BASE_SHA, between install and build", async () => {
  const yml = await readSource(workflowPath);
  const names = yml.match(/- name: Prettier on changed files/g) ?? [];
  assert.equal(names.length, 1, "expected exactly one Prettier step");
  const step = yml.match(
    /- name: Prettier on changed files\n((?: {8,}.*\n)+)/,
  )?.[1];
  assert.ok(step, "missing `Prettier on changed files` step");
  assert.match(step, /if: github\.base_ref == 'develop'/);
  assert.match(
    step,
    /BASE_SHA: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/,
  );
  assert.match(
    step,
    /run: bash \.github\/workflows\/prettier-changed\.sh "\$BASE_SHA"/,
  );
  const at = yml.indexOf("- name: Prettier on changed files");
  assert.ok(at > yml.indexOf("pnpm install --frozen-lockfile"));
  assert.ok(at < yml.indexOf("run: pnpm build"));
});

test("NRD-615 AC3 SCci-verify-14 the reflow step is found by its command, its name has no % and no digit, and it keeps its 5 minute timeout", async () => {
  const yml = await readSource(workflowPath);
  const step = yml
    .match(/- name: ([^\n]+)\n((?: {8,}.*\n?)+)/g)
    ?.find((s) => /run: pnpm check:reflow:dist$/m.test(s));
  assert.ok(step, "missing the step that runs `pnpm check:reflow:dist`");
  const name = step.match(/- name: ([^\n]+)/)[1];
  assert.doesNotMatch(name, /%/, "the step name has no percentage");
  assert.doesNotMatch(name, /\d/, "the step name has no digit");
  assert.match(step, /^\s+timeout-minutes: 5$/m);
});

test("NRD-737 AC1 AC2 AC4 the config declares that no CI run exists after the merge", async () => {
  const { ci } = JSON.parse(await readSource(".claude/harness.json"));
  assert.ok(
    Object.hasOwn(ci, "mainHealthWorkflow"),
    "ci.mainHealthWorkflow must stay present: without it every merge is refused",
  );
  assert.strictEqual(
    ci.mainHealthWorkflow,
    null,
    "ci.mainHealthWorkflow must be null: no verify run exists after a merge",
  );
});

test("NRD-737 AC3 the verify check stays required on every pull request", async () => {
  const { ci } = JSON.parse(await readSource(".claude/harness.json"));
  assert.deepStrictEqual(ci.requiredChecks, ["verify"]);
  assert.strictEqual(ci.workflowFile, "ci.yml");
});

test("NRD-737 AC5 ADR 0011 says develop is not checked after a merge", async () => {
  const adr = await readSource("docs/adr/0011-ci-verify-workflow.md");
  const section = adr.match(
    /^## Amendment \([^)]*NRD-737\)[\s\S]*?(?=^## |(?![\s\S]))/m,
  )?.[0];
  assert.ok(section, "missing the `## Amendment (..., NRD-737)` section");
  assert.match(section, /mainHealthWorkflow/);
  assert.match(section, /`develop` is not checked after a merge/);
  assert.match(
    section,
    /at the latest, in the `develop` to `main` pull request/,
  );
});
