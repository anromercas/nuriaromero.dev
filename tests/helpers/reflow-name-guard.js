// Name guard for the shared reflow-sweep test files.
// Same id shapes as the story-trace report: case sensitive, anywhere in the
// text (titles, comments and messages), not glued to a letter or digit before
// the id and not followed by a digit. Two shapes are rejected: a criterion id
// (two capital letters "AC" and a number) and a scenario id (two capital
// letters "SC", an optional capability name and a number).
// This file is itself guarded, so no comment or message here may carry a full
// id: the patterns below are written without a digit after the letters.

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

const LOOSE_ID =
  /(?<![A-Za-z0-9])(?:AC|SC(?:[A-Za-z0-9][A-Za-z0-9-]*-)?)\d+(?![0-9])/g;
const TEST_OPEN = /^test\(/;
const SAME_LINE_END = /^\}\);/;
const OWN_LINE_END = /^\);/;
const CLOSES_HERE = /\)\s*;\s*$/;

// Reads the string literals of a title that start after `test(` and may be on
// the next lines and joined with a plus sign. Returns null when the first
// token is not a string literal.
function readTitle(lines, row) {
  let r = row;
  let c = "test(".length;
  let title = "";
  let titleRow = null;
  for (;;) {
    while (r < lines.length) {
      while (c < lines[r].length && /\s/.test(lines[r][c])) c++;
      if (c < lines[r].length) break;
      r++;
      c = 0;
    }
    const quote = lines[r]?.[c];
    if (quote !== '"' && quote !== "'" && quote !== "`") break;
    let at = c + 1;
    let text = "";
    while (at < lines[r].length && lines[r][at] !== quote) {
      if (lines[r][at] === "\\" && at + 1 < lines[r].length) {
        text += lines[r][at + 1];
        at += 2;
      } else {
        text += lines[r][at++];
      }
    }
    if (at >= lines[r].length)
      return title === "" ? null : { title, titleRow, endRow: r };
    title += text;
    titleRow ??= r;
    c = at + 1;
    while (r < lines.length) {
      while (c < lines[r].length && /\s/.test(lines[r][c])) c++;
      if (c < lines[r].length) break;
      r++;
      c = 0;
    }
    if (lines[r]?.[c] !== "+") return { title, titleRow, endRow: r };
    c++;
    // The next literal follows, maybe on the next line.
    const keep = { r, c };
    r = keep.r;
    c = keep.c;
  }
  return title === "" ? null : { title, titleRow, endRow: r };
}

// A test starts with `test(` in column 0. The title is the first text, on the
// same line or the next one, also when joined with a plus sign. A title on the
// start line closes with a column-0 `});` or on its own line; a title on a
// later line closes with a column-0 `);`. Lines are 0-based in the result.
export function testBlocks(source) {
  const lines = source.split("\n");
  const blocks = [];
  lines.forEach((text, row) => {
    if (!TEST_OPEN.test(text)) return;
    const read = readTitle(lines, row);
    if (read === null) return;
    blocks.push({ title: read.title, start: row, end: null, read });
  });
  blocks.forEach((block, index) => {
    const { read } = block;
    const ownLine = read.titleRow !== block.start;
    const lastTitleLine = lines[read.titleRow];
    let end = null;
    if (!ownLine && CLOSES_HERE.test(lines[read.endRow] ?? lastTitleLine)) {
      end = read.endRow;
    } else {
      const closer = ownLine ? OWN_LINE_END : SAME_LINE_END;
      for (let r = read.endRow; r < lines.length; r++) {
        if (closer.test(lines[r])) {
          end = r;
          break;
        }
      }
    }
    const next = blocks[index + 1]?.start ?? lines.length;
    block.end = end === null || end >= next ? next - 1 : end;
    delete block.read;
  });
  return blocks;
}

export function testTitles(source) {
  return testBlocks(source).map((block) => block.title);
}

// A loose id inside a test block is reported with the title; outside any
// block, by line. Lines are 1-based in the findings.
export function looseIdFindings(file, source) {
  const blocks = testBlocks(source);
  const findings = [];
  source.split("\n").forEach((text, index) => {
    const block = blocks.find((b) => b.start <= index && index <= b.end);
    for (const match of text.matchAll(LOOSE_ID)) {
      findings.push(
        block === undefined
          ? { file, line: index + 1, id: match[0] }
          : { file, test: block.title, line: index + 1, id: match[0] },
      );
    }
  });
  return findings;
}

// sources: { [file]: text }. The guard: only the shared sweep files are
// watched; a story file of its own gives no finding.
export function sharedLooseIds(sources) {
  return Object.entries(sources)
    .filter(([file]) => SHARED_SWEEP_TEST_FILES.includes(file))
    .flatMap(([file, source]) => looseIdFindings(file, source));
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
          // Whole token: nothing word-like glued before, no letter or digit
          // right after.
          const before = title[at - 1] ?? "";
          const after = title[at + criterion.length] ?? "";
          if (!/[A-Za-z0-9_-]/.test(before) && !/[A-Za-z0-9]/.test(after)) {
            return true;
          }
        }
        return false;
      }),
  );
}

const STORY_PREFIX =
  /^\(?NRD-\d+(?: criterion \d+| criteria \d+(?:, \d+)*(?: and \d+)?)?\)?\s+/;
const SCENARIO_HEAD = /^([a-z][a-z0-9-]*) scenario «/;

// The scenarios a title names in their place: at its start, after the story
// prefix, or chained with « and ». Names may hold nested « » pairs.
export function scenariosNamed(title) {
  const found = [];
  let rest = title.replace(STORY_PREFIX, "");
  for (;;) {
    const head = SCENARIO_HEAD.exec(rest);
    if (head === null) return found;
    let depth = 1;
    let at = head[0].length;
    for (; at < rest.length && depth > 0; at++) {
      if (rest[at] === "«") depth++;
      else if (rest[at] === "»") depth--;
    }
    if (depth > 0) return found;
    found.push(rest.slice(0, at));
    if (!rest.startsWith(" and ", at)) return found;
    rest = rest.slice(at + " and ".length);
  }
}

// sources: { [file]: text }; known: Set of "capability scenario «name»".
// One finding per scenario a title cites that is not in `known`.
export function unknownScenarios(sources, known) {
  return Object.entries(sources).flatMap(([file, source]) =>
    testTitles(source)
      .flatMap(scenariosNamed)
      .filter((full) => !known.has(full))
      .map((full) => `${file}: ${full}`),
  );
}
