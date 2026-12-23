import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import {
  listWordCounts,
  wordBudgetFailures,
} from "../scripts/lib/page-contract.mjs";
import { templatePages } from "../scripts/lib/template-pages.mjs";

const words = (n, w = "palabra") => Array(n).fill(w).join(" ");

/** A page whose <main> has `own` own words and one post card per entry of `cards`. */
function blogPage({ own, cards, cardClass = "post-row" }) {
  const items = cards
    .map(
      (n, i) =>
        `<li class="${cardClass}"><a href="/blog/post-${i + 1}/">${words(n)}</a></li>`,
    )
    .join("\n");
  return `<html><body><header>${words(40, "cabecera")}</header><main><p>${words(own)}</p><ul>${items}</ul></main></body></html>`;
}

// Limits of the function tests: not the real ones, so the tests do not move with them.
const list = { min: 40, ownMax: 30, cardMax: 12, cardClass: "post-row" };
const entry = { route: "/blog/", listWords: list };

const registry = templatePages.find((e) => e.route === "/blog/");
const rl = registry.listWords;
const repo = new URL("../", import.meta.url);

/** Cards of at most `max` words that add up to `total` words; none for 0. */
function cardsFor(total, max) {
  const cards = Array(Math.floor(total / max)).fill(max);
  if (total % max) cards.push(total % max);
  return cards;
}

/**
 * One page per limit, computed from the limits themselves. Each case breaks at most
 * one limit when ownMax < min <= ownMax + 8 * cardMax; `expected` is what
 * wordBudgetFailures reports for the "/blog/" route.
 */
function limitCases({ min, ownMax, cardMax }) {
  const full = Array(8).fill(cardMax);
  const totalWords = (own, cards) => own + cards.reduce((s, n) => s + n, 0);
  const outside = (cards) => `${cards.length} post cards`;
  const shortCards = cardsFor(min - 1 - ownMax, cardMax);
  return [
    { name: "ok", own: ownMax, cards: full, expected: [] },
    {
      name: "own",
      own: ownMax + 1,
      cards: full,
      expected: [
        `/blog/: ${ownMax + 1} own words outside ${outside(full)}, max ${ownMax}`,
      ],
    },
    {
      name: "card",
      own: ownMax,
      cards: [cardMax + 1, ...full.slice(1)],
      expected: [
        `/blog/: post "post-1" card has ${cardMax + 1} words, max ${cardMax}`,
      ],
    },
    {
      name: "min",
      own: ownMax,
      cards: shortCards,
      expected: [
        `/blog/: ${totalWords(ownMax, shortCards)} visible words, expected at least ${min}`,
      ],
    },
  ];
}

/**
 * Every phrase of the requirement "The blog index stays short" that states a limit, its
 * scenarios included. `scope` is "" for the requirement text or the start of a scenario
 * title; the first pattern of each limit reads the limit itself. Lazy `[^.]*?`: a greedy
 * one would let "own text" reach the card limit further on in the sentence.
 */
const phrases = {
  min: [
    { scope: "", pattern: /at least (\d+) in total/ },
    { scope: "Total under the minimum", pattern: /fewer than (\d+) visible/ },
  ],
  ownMax: [
    { scope: "", pattern: /own text[^.]*?at most (\d+) words/ },
    { scope: "Word cap", pattern: /own text at most (\d+)/ },
    {
      scope: "Own text over its maximum",
      pattern: /own text of the page has more than (\d+) words/,
    },
    { scope: "Own text over its maximum", pattern: /the maximum, (\d+)/ },
  ],
  cardMax: [
    { scope: "", pattern: /each post card[^.]*?at most (\d+) words/ },
    { scope: "Word cap", pattern: /each card has at most (\d+) words/ },
    {
      scope: "A post card over its maximum",
      pattern: /card of one post has more than (\d+) words/,
    },
    { scope: "A post card over its maximum", pattern: /the maximum, (\d+)/ },
    {
      scope: "Drafts do not count",
      pattern: /card would have more than (\d+) words/,
    },
  ],
};

/** One line per limit phrase of `section` that differs from `limits`, starting with the limit name. */
function mismatches(section, limits) {
  const [body, ...scenarios] = section.split("#### Scenario:");
  const lines = [];
  for (const [limit, list] of Object.entries(phrases))
    for (const { scope, pattern } of list) {
      const text = scope
        ? scenarios.find((s) => s.trimStart().startsWith(scope))
        : body;
      const found = text?.match(pattern);
      if (!found)
        lines.push(
          `${limit}: phrase ${pattern} not found in "${scope || "requirement"}"`,
        );
      else if (Number(found[1]) !== limits[limit])
        lines.push(
          `${limit}: spec says ${found[1]} in "${scope || "requirement"}", source has ${limits[limit]}`,
        );
    }
  return lines;
}

test("NRD-622 criterion 2: listWordCounts returns total, own and cards", () => {
  const html = blogPage({ own: 100, cards: [50, 40] });
  const counts = listWordCounts(html, "post-row");
  assert.equal(counts.total, 190);
  assert.equal(counts.own, 100);
  assert.deepEqual(counts.cards, [
    { slug: "post-1", words: 50 },
    { slug: "post-2", words: 40 },
  ]);
  assert.equal(
    counts.own + counts.cards.reduce((s, c) => s + c.words, 0),
    counts.total,
  );
});

test("NRD-622 criterion 2: listWordCounts ignores excluded blocks, outside-main cards and similar classes", () => {
  const html = `<html><body>
<ul><li class="post-row"><a href="/blog/fuera/">${words(30)}</a></li></ul>
<main><p>${words(10)}</p>
<div data-word-budget="exclude"><li class="post-row">${words(25)}</li></div>
<ul><li class="post-rows">${words(7)}</li>
<li class="x post-row y"><a href="/blog/uno/">${words(5)}</a><ul><li>${words(3)}</li></ul></li>
<li class="post-row">${words(4)}</li></ul></main></body></html>`;
  const counts = listWordCounts(html, "post-row");
  assert.deepEqual(counts.cards, [
    { slug: "uno", words: 8 },
    { slug: "#2", words: 4 },
  ]);
  assert.equal(counts.total, 10 + 7 + 8 + 4);
  assert.equal(counts.own, 17);
});

test("NRD-622 criterion 2 SCblog-index-2: own words at the maximum pass, one more fails", () => {
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 30, cards: [10] }), entry),
    [],
  );
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 31, cards: [10] }), entry),
    ["/blog/: 31 own words outside 1 post cards, max 30"],
  );
});

test("NRD-622 criterion 3 SCblog-index-3: card at the maximum passes, one more fails with its slug", () => {
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 30, cards: [12] }), entry),
    [],
  );
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 30, cards: [12, 13] }), entry),
    ['/blog/: post "post-2" card has 13 words, max 12'],
  );
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 30, cards: [14, 13] }), entry),
    [
      '/blog/: post "post-1" card has 14 words, max 12',
      '/blog/: post "post-2" card has 13 words, max 12',
    ],
  );
});

test("NRD-622 criterion 7 SCblog-index-7: total under the minimum fails, the minimum passes", () => {
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 30, cards: [9] }), entry),
    ["/blog/: 39 visible words, expected at least 40"],
  );
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 30, cards: [10] }), entry),
    [],
  );
});

test("NRD-622 criterion 5 SCblog-index-5: words range keeps its text, no field gives no failure", () => {
  const e = { route: "/otra/", words: [20, 70] };
  assert.deepEqual(wordBudgetFailures(blogPage({ own: 20, cards: [] }), e), []);
  assert.deepEqual(wordBudgetFailures(blogPage({ own: 70, cards: [] }), e), []);
  assert.deepEqual(wordBudgetFailures(blogPage({ own: 19, cards: [] }), e), [
    "/otra/: 19 visible words, expected 20-70",
  ]);
  assert.deepEqual(wordBudgetFailures(blogPage({ own: 71, cards: [] }), e), [
    "/otra/: 71 visible words, expected 20-70",
  ]);
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 9000, cards: [] }), { route: "/x/" }),
    [],
  );
});

test("NRD-622 criterion 2: a page with no card found fails on own words", () => {
  const html = blogPage({ own: 25, cards: [15], cardClass: "renamed" });
  assert.deepEqual(wordBudgetFailures(html, entry), [
    "/blog/: 40 own words outside 0 post cards, max 30",
  ]);
});

test("NRD-622 criterion 5 SCblog-index-5: only /blog/ declares listWords, without words, and min > ownMax", () => {
  const withList = templatePages.filter((e) => e.listWords);
  assert.deepEqual(
    withList.map((e) => e.route),
    ["/blog/"],
  );
  assert.equal(registry.words, undefined);
  assert.ok(rl.min > rl.ownMax);
  for (const e of templatePages.filter((e) => !e.listWords))
    assert.ok(Array.isArray(e.words), `${e.route} keeps words`);
});

test("NRD-622 criterion 1 SCblog-index-1: 8, 12 and 20 full cards give no failure", () => {
  for (const n of [8, 12, 20])
    assert.deepEqual(
      wordBudgetFailures(
        blogPage({
          own: rl.ownMax,
          cards: Array(n).fill(rl.cardMax),
          cardClass: rl.cardClass,
        }),
        registry,
      ),
      [],
      `${n} cards`,
    );
});

/**
 * Runs scripts/check-seo-17.mjs in a temporary copy of the scripts whose registry holds
 * only the real /blog/ entry, against a dist with `html` as the /blog/ page.
 * `registry` replaces the source of that registry; `timeoutMs` kills a check that does not end.
 */
async function runCheck(html, { timeoutMs = 30000, registry } = {}) {
  const dir = await mkdtemp(join(tmpdir(), "nrd638-"));
  try {
    await mkdir(join(dir, "scripts"));
    await cp(
      new URL("scripts/check-seo-17.mjs", repo),
      join(dir, "scripts/check-seo-17.mjs"),
    );
    await cp(new URL("scripts/lib", repo), join(dir, "scripts/lib"), {
      recursive: true,
    });
    await rename(
      join(dir, "scripts/lib/template-pages.mjs"),
      join(dir, "scripts/lib/all-pages.mjs"),
    );
    await writeFile(
      join(dir, "scripts/lib/template-pages.mjs"),
      registry ??
        `import { templatePages as all } from "./all-pages.mjs";\nexport const templatePages = all.filter((e) => e.route === "/blog/");\n`,
    );
    await mkdir(join(dir, "dist/blog"), { recursive: true });
    await writeFile(join(dir, "dist/blog/index.html"), html);
    const r = spawnSync(
      process.execPath,
      [join(dir, "scripts/check-seo-17.mjs")],
      { encoding: "utf8", timeout: timeoutMs, killSignal: "SIGKILL" },
    );
    if (r.error?.code === "ETIMEDOUT")
      throw Object.assign(
        new Error(
          `check-seo-17 did not finish: timed out after ${timeoutMs} ms`,
        ),
        { pid: r.pid },
      );
    if (r.error) throw r.error;
    return { code: r.status, stderr: r.stderr };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const realPage = (c) =>
  blogPage({ own: c.own, cards: c.cards, cardClass: rl.cardClass });

test("NRD-638 AC2: check-seo-17 with only the real /blog/ entry ends without error when every limit is met", async () => {
  const ok = limitCases(rl).find((c) => c.name === "ok");
  assert.deepEqual(await runCheck(realPage(ok)), { code: 0, stderr: "" });
});

for (const name of ["own", "card", "min"])
  test(`NRD-638 AC3: check-seo-17 with only the real /blog/ entry fails only on the ${name} limit`, async () => {
    const c = limitCases(rl).find((x) => x.name === name);
    assert.equal(c.expected.length, 1);
    assert.deepEqual(await runCheck(realPage(c)), {
      code: 1,
      stderr: `check-seo-17: ${c.expected[0]}\n`,
    });
  });

test("NRD-638 AC1: each computed case breaks only its own limit for the real limits, changed limits and the range edges", () => {
  const valid = ({ min, ownMax, cardMax }) =>
    min > ownMax && min <= ownMax + 8 * cardMax;
  const sets = [
    rl,
    { ...rl, min: rl.min - 1 },
    { ...rl, min: rl.min + 1 },
    { ...rl, ownMax: rl.ownMax - 1 },
    { ...rl, ownMax: rl.ownMax + 1 },
    { ...rl, cardMax: rl.cardMax - 1 },
    { ...rl, cardMax: rl.cardMax + 1 },
    { min: 40, ownMax: 30, cardMax: 12 },
    { min: 31, ownMax: 30, cardMax: 12 },
    { min: 30 + 8 * 12, ownMax: 30, cardMax: 12 },
    { min: 7, ownMax: 6, cardMax: 1 },
  ].filter(valid);
  assert.ok(sets.length >= 8, "enough valid limit sets");
  for (const limits of sets)
    for (const c of limitCases(limits))
      assert.deepEqual(
        wordBudgetFailures(
          blogPage({ own: c.own, cards: c.cards, cardClass: "post-row" }),
          { route: "/blog/", listWords: { ...limits, cardClass: "post-row" } },
        ),
        c.expected,
        `${c.name} with ${JSON.stringify(limits)}`,
      );
});

/** The requirement of the blog index spec that states the limits, from the active spec. */
async function specSection() {
  const heading = "The blog index stays short";
  const changes = new URL("openspec/changes/", repo);
  const active = (await readdir(changes, { withFileTypes: true }))
    .filter((d) => d.isDirectory() && d.name !== "archive")
    .map((d) => `openspec/changes/${d.name}/specs/blog-index/spec.md`);
  for (const path of [...active, "openspec/specs/blog-index/spec.md"]) {
    if (!existsSync(new URL(path, repo))) continue;
    const spec = await readFile(new URL(path, repo), "utf8");
    const section = spec
      .split("### Requirement:")
      .find((s) => s.startsWith(` ${heading}`));
    if (section) return section;
  }
  assert.fail(`requirement "${heading}" not found in an active spec`);
}

test("NRD-638 AC5: the spec states every limit of the registry in each of its phrases", async () => {
  assert.deepEqual(mismatches(await specSection(), rl), []);
});

test("NRD-638 AC5: a limit changed to the value of another one is named, whatever the other uses it for", async () => {
  const section = await specSection();
  const fromSpec = Object.fromEntries(
    Object.keys(phrases).map((limit) => {
      const [{ pattern }] = phrases[limit];
      return [limit, Number(section.match(pattern)[1])];
    }),
  );
  assert.deepEqual(mismatches(section, fromSpec), []);
  for (const limit of Object.keys(phrases))
    for (const other of Object.keys(phrases).filter((o) => o !== limit)) {
      const lines = mismatches(section, {
        ...fromSpec,
        [limit]: fromSpec[other],
      });
      assert.equal(lines.length, phrases[limit].length, `${limit} as ${other}`);
      for (const line of lines)
        assert.ok(line.startsWith(`${limit}: `), `${line} names ${limit}`);
    }
  const gone = section.replace("the maximum, ", "the limit, ");
  assert.ok(
    mismatches(gone, fromSpec).some((l) => l.startsWith("ownMax: ")),
    "a phrase not found is a difference",
  );
});

test("NRD-638 AC4: all imports sit before the first test and nothing is exported", async () => {
  const source = await readFile(new URL(import.meta.url), "utf8");
  const firstTest = source.search(/^test\(/m);
  assert.ok(firstTest > 0, "file has tests");
  assert.doesNotMatch(source.slice(firstTest), /^import\s/m, "late import");
  assert.doesNotMatch(source, /^export\s/m, "export");
});

test("NRD-661 AC2: a check that never ends and ignores SIGTERM fails with a timeout and leaves no process", async () => {
  const hanging = [
    'process.on("SIGTERM", () => {});',
    "setInterval(() => {}, 1000);",
    "export const templatePages = [];",
    "await new Promise(() => {});",
  ].join("\n");
  let error;
  try {
    await runCheck("<html></html>", { timeoutMs: 1000, registry: hanging });
  } catch (e) {
    error = e;
  }
  assert.ok(error, "runCheck rejects");
  assert.match(error.message, /timed out after 1000 ms/);
  assert.ok(Number.isInteger(error.pid), "the error carries the pid");
  assert.throws(() => process.kill(error.pid, 0), { code: "ESRCH" });
});

/** Names imported by `source` that appear nowhere else in it (not in comments or strings). */
function unusedImports(source) {
  const importPattern = new RegExp(
    ["^import\\s+([^;]*?)\\s+from\\s+\\x22[^\\x22]+\\x22;"].join(""),
    "gm",
  );
  const names = [];
  for (const [, clause] of source.matchAll(importPattern)) {
    const named = clause.match(/\{([^}]*)\}/);
    const rest = clause.replace(/\{[^}]*\}/, "");
    for (const part of rest.split(",")) {
      const star = part.match(/\*\s+as\s+(\w+)/);
      const name = star ? star[1] : part.trim();
      if (name) names.push(name);
    }
    for (const part of named ? named[1].split(",") : []) {
      const name = part
        .trim()
        .split(/\s+as\s+/)
        .pop();
      if (name) names.push(name);
    }
  }
  const skip = new RegExp(
    [
      "\\x22(?:\\\\.|[^\\x22\\\\\\n])*\\x22",
      "\\x27(?:\\\\.|[^\\x27\\\\\\n])*\\x27",
      "\\x60(?:\\\\.|[^\\x60\\\\])*\\x60",
      "\\/\\*[\\s\\S]*?\\*\\/",
      "\\/\\/[^\\n]*",
    ].join("|"),
    "g",
  );
  const code = source
    .replace(importPattern, " ")
    .replace(skip, (m) =>
      m.startsWith("\x60")
        ? [...m.matchAll(/\$\{([^}]*)\}/g)].map((x) => x[1]).join(" ")
        : " ",
    );
  return names.filter((n) => !new RegExp(`\\b${n}\\b`).test(code));
}

test("NRD-661 AC3: unusedImports names the unused import, whatever its form, and ignores uses in comments and strings", () => {
  const imp = (clause, from) =>
    ["import", clause, "from", `"${from}";`].join(" ");
  const source = [
    imp("def, { used, other as alias, gone }", "a"),
    imp("* as ns", "b"),
    imp("{\n  multi,\n  lines,\n}", "c"),
    imp("{ inComment, inString, inTemplate }", "d"),
    "// inComment is only named here",
    "/* and inComment here */",
    'const text = "inString";',
    "const t = `inTemplate`;",
    "used(def, ns, multi);",
  ].join("\n");
  assert.deepEqual(unusedImports(source), [
    "alias",
    "gone",
    "lines",
    "inComment",
    "inString",
    "inTemplate",
  ]);
  assert.deepEqual(unusedImports(imp("{ x }", "e") + "\nx();"), []);
});

test("NRD-661 AC4: every import of this file is used", async () => {
  const source = await readFile(new URL(import.meta.url), "utf8");
  assert.deepEqual(unusedImports(source), []);
});

test("NRD-661 AC1: the file declares const words once, so no local constant hides the helper", async () => {
  const source = await readFile(new URL(import.meta.url), "utf8");
  assert.equal(source.match(/^\s*const words\b/gm).length, 1);
});
