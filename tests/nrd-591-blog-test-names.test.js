import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { looseIdFindings, testTitles } from "./helpers/reflow-name-guard.js";

const FILES = [
  "tests/blog-shortlist-dedup.test.js",
  "tests/blog-topic-dedup.test.js",
];
const MIN_TESTS = {
  "tests/blog-shortlist-dedup.test.js": 21,
  "tests/blog-topic-dedup.test.js": 13,
};

const sources = Object.fromEntries(
  FILES.map((file) => [
    file,
    readFileSync(new URL(`../${file}`, import.meta.url), "utf8"),
  ]),
);

const WORDED_TITLES = {
  "tests/blog-shortlist-dedup.test.js": [
    "NRD-538 criteria 1, 2, 3 and 4 blog-topic-dedup scenario «Draft drops a shortlist candidate with its file» and blog-topic-dedup scenario «Draft wins over a settled queued idea» and blog-topic-dedup scenario «Published post» and blog-topic-dedup scenario «Free idea kept»: CLI keeps the free idea and prints one reason per rule",
    "blog-topic-dedup scenario «Reasons printed»: CLI --json includes the four dropped entries",
    "blog-topic-dedup scenario «Owner's example»: the two SEO/SEM questions become one group",
    "blog-topic-dedup scenario «Single-token cores stay apart» and blog-topic-dedup scenario «Different intents stay apart»: single-token cores and different intents are not grouped",
    "blog-topic-dedup scenario «Owner's example»: CLI prints one candidate for the pair and lists it under Variantes agrupadas",
  ],
  "tests/blog-topic-dedup.test.js": [
    "NRD-538 criterion 2 blog-topic-dedup scenario «Published post»: published post drops a candidate, real titles",
    "NRD-538 criterion 1 blog-topic-dedup scenario «Draft drops a shortlist candidate with its file»: readPosts reads title, draft flag and repo-relative source, sorted by slug",
    "NRD-538 criterion 1 blog-topic-dedup scenario «Draft drops a shortlist candidate with its file»: draft post drops with draft-post and its file",
    "NRD-538 criterion 3 blog-topic-dedup scenario «Free idea kept»: free idea is kept when no post covers it",
    "NRD-538 criterion 4 blog-topic-dedup scenario «Draft wins over a settled queued idea»: draft wins over a settled queued idea",
    "NRD-538 criterion 2 blog-topic-dedup scenario «Published post wins over a draft»: published post wins over a draft covering the same candidate",
    "NRD-538 criterion 6 blog-topic-dedup scenario «Ambiguous draft flag counts as a draft»: ambiguous draft flags read through readPosts drop with draft-post, never published-post",
    "NRD-566 criterion 3: quoted draft key or BOM reads as draft with the right title and drops the idea with draft-post",
  ],
};

test("AC1: NRD-591 criterion 1 blog topic test files carry no loose scenario or criterion id in titles, comments or messages", () => {
  const report = Object.entries(sources)
    .flatMap(([file, source]) => looseIdFindings(file, source))
    .map(
      (f) => `${f.file}${f.test ? ` "${f.test}"` : `:${f.line}`} has ${f.id}`,
    );
  assert.deepEqual(report, []);
});

test("AC2: NRD-591 criterion 2 the former id titles name each scenario in words and each criterion with its story key", () => {
  for (const [file, expected] of Object.entries(WORDED_TITLES)) {
    const titles = testTitles(sources[file]);
    const missing = expected.filter((title) => !titles.includes(title));
    assert.deepEqual(missing, [], file);
  }
});

test("AC3: NRD-591 criterion 3 both files keep at least their test count", () => {
  for (const [file, min] of Object.entries(MIN_TESTS)) {
    assert.ok(testTitles(sources[file]).length >= min, file);
  }
});
