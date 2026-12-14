// Name guard for the shared reflow-sweep test files.
// Same id shape as the story-trace report: case sensitive, anywhere in the
// text, not glued to a letter or digit before "AC" and not followed by a digit.
// The patterns below are written without a digit after the two letters so this
// file does not trip its own guard.

export const SHARED_SWEEP_TEST_FILES = [
  "tests/reflow-sweep.test.js",
  "tests/reflow-sweep-options.test.js",
  "tests/reflow-ci.test.js",
  "tests/reflow-sweep-test-names.test.js",
  "tests/helpers/reflow-name-guard.js",
];

// Criteria that NRD-562 moved from loose ids to words: each must still appear
// in at least one test title of the shared files.
export const WORDED_CRITERIA = [
  "NRD-478 criterion 4",
  "NRD-480 criterion 3",
  "NRD-487 criterion 4",
  "NRD-487 criterion 1",
];

const LOOSE_ID = /(?<![A-Za-z0-9])AC\d+(?![0-9])/g;
const TEST_START = /^test\((["'`])(.*)\1\s*,/;
const TEST_END = /^\}\);/;

function testTitles(source) {
  const titles = [];
  for (const line of source.split("\n")) {
    const start = TEST_START.exec(line);
    if (start) titles.push(start[2]);
  }
  return titles;
}

// A test is the block from a column-0 `test("title"` line to the next column-0
// `});`. A loose id inside it is reported with the title; outside, by line.
export function looseIdFindings(file, source) {
  const findings = [];
  let current = null;
  source.split("\n").forEach((text, index) => {
    const start = TEST_START.exec(text);
    if (start) current = start[2];
    for (const match of text.matchAll(LOOSE_ID)) {
      const finding = { file, line: index + 1, id: match[0] };
      if (current !== null) finding.test = current;
      findings.push(finding);
    }
    if (current !== null && TEST_END.test(text)) current = null;
  });
  return findings.map((f) =>
    f.test === undefined
      ? { file: f.file, line: f.line, id: f.id }
      : { file: f.file, test: f.test, line: f.line, id: f.id },
  );
}

// sources: { [file]: text }. Returns the worded criteria that no test title
// of any given file names.
export function missingWordedCriteria(sources) {
  const titles = Object.values(sources).flatMap(testTitles);
  return WORDED_CRITERIA.filter(
    (criterion) =>
      !titles.some((title) => {
        for (
          let at = title.indexOf(criterion);
          at !== -1;
          at = title.indexOf(criterion, at + 1)
        ) {
          // Whole token: no digit right after, like the story-trace rule.
          if (!/[0-9]/.test(title[at + criterion.length] ?? "")) return true;
        }
        return false;
      }),
  );
}
