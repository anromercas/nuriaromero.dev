import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// A PR that only records history measurements has nothing for QA to try, so
// every configured history folder must be listed in repo.qaExemptPaths.
const config = JSON.parse(
  await readFile(new URL("../.claude/harness.json", import.meta.url), "utf8"),
);

// Entries ending in "/" cover the whole folder; any other entry is one file.
const isExempt = (path, entries) =>
  entries.some((entry) =>
    entry.endsWith("/") ? path.startsWith(entry) : path === entry,
  );

const allExempt = (paths, entries) =>
  paths.every((path) => isExempt(path, entries));

function missingHistoryFolders({ repo, seo }) {
  return [seo.rankTracking.historyDir, seo.geo.historyDir].filter(
    (dir) => !isExempt(`${dir}/history.jsonl`, repo.qaExemptPaths),
  );
}

function assertHistoryFoldersExempt(candidate) {
  const missing = missingHistoryFolders(candidate);
  assert.deepEqual(
    missing,
    [],
    `history folders missing from repo.qaExemptPaths: ${missing.join(", ")}`,
  );
}

const without = (entry) => ({
  ...config,
  repo: {
    ...config.repo,
    qaExemptPaths: config.repo.qaExemptPaths.filter((path) => path !== entry),
  },
});

test("AC4: every configured history folder is exempt from QA", () => {
  assertHistoryFoldersExempt(config);
});

test("AC4: the failure names the history folder that is not exempt", () => {
  for (const dir of ["seo/geo", "seo/ranks"]) {
    assert.throws(() => assertHistoryFoldersExempt(without(`${dir}/`)), {
      message: new RegExp(`missing from repo\\.qaExemptPaths: ${dir}`),
    });
  }
});

test("AC1: a change to the AI answer history alone is exempt from QA", () => {
  assert.equal(
    allExempt(["seo/geo/history.jsonl"], config.repo.qaExemptPaths),
    true,
  );
});

test("AC2: the history plus a non-exempt file still needs QA", () => {
  assert.equal(
    allExempt(
      ["seo/geo/history.jsonl", "src/pages/index.astro"],
      config.repo.qaExemptPaths,
    ),
    false,
  );
});
