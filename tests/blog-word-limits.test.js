import { test } from "node:test";
import assert from "node:assert/strict";
import {
  listWordCounts,
  wordBudgetFailures,
} from "../scripts/lib/page-contract.mjs";

const words = (n, w = "palabra") => Array(n).fill(w).join(" ");

/** A page whose <main> has `own` own words and one post card per entry of `cards`. */
export function blogPage({ own, cards, cardClass = "post-row" }) {
  const items = cards
    .map(
      (n, i) =>
        `<li class="${cardClass}"><a href="/blog/post-${i + 1}/">${words(n)}</a></li>`,
    )
    .join("\n");
  return `<html><body><header>${words(40, "cabecera")}</header><main><p>${words(own)}</p><ul>${items}</ul></main></body></html>`;
}

const list = { min: 150, ownMax: 130, cardMax: 60, cardClass: "post-row" };
const entry = { route: "/blog/", listWords: list };

test("NRD-622 AC2: listWordCounts returns total, own and cards", () => {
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

test("NRD-622 AC2: listWordCounts ignores excluded blocks, outside-main cards and similar classes", () => {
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

test("NRD-622 AC2 SCblog-index-2: own words at the maximum pass, one more fails", () => {
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 130, cards: [50] }), entry),
    [],
  );
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 131, cards: [50] }), entry),
    ["/blog/: 131 own words outside 1 post cards, max 130"],
  );
});

test("NRD-622 AC3 SCblog-index-3: card at the maximum passes, one more fails with its slug", () => {
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 100, cards: [60] }), entry),
    [],
  );
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 100, cards: [60, 61] }), entry),
    ['/blog/: post "post-2" card has 61 words, max 60'],
  );
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 100, cards: [70, 61] }), entry),
    [
      '/blog/: post "post-1" card has 70 words, max 60',
      '/blog/: post "post-2" card has 61 words, max 60',
    ],
  );
});

test("NRD-622 AC7 SCblog-index-7: total under the minimum fails, the minimum passes", () => {
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 100, cards: [49] }), entry),
    ["/blog/: 149 visible words, expected at least 150"],
  );
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 100, cards: [50] }), entry),
    [],
  );
});

test("NRD-622 AC5 SCblog-index-5: words range keeps its text, no field gives no failure", () => {
  const e = { route: "/contacto/", words: [150, 450] };
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 150, cards: [] }), e),
    [],
  );
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 450, cards: [] }), e),
    [],
  );
  assert.deepEqual(wordBudgetFailures(blogPage({ own: 149, cards: [] }), e), [
    "/contacto/: 149 visible words, expected 150-450",
  ]);
  assert.deepEqual(wordBudgetFailures(blogPage({ own: 451, cards: [] }), e), [
    "/contacto/: 451 visible words, expected 150-450",
  ]);
  assert.deepEqual(
    wordBudgetFailures(blogPage({ own: 9000, cards: [] }), { route: "/x/" }),
    [],
  );
});

test("NRD-622 AC2: a page with no card found fails on own words", () => {
  const html = blogPage({ own: 100, cards: [50], cardClass: "renamed" });
  assert.deepEqual(wordBudgetFailures(html, entry), [
    "/blog/: 150 own words outside 0 post cards, max 130",
  ]);
});

// --- Registry, check script and spec (task 1.2) ------------------------------

import { mkdtemp, mkdir, cp, writeFile, rm, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { templatePages } from "../scripts/lib/template-pages.mjs";

const registry = templatePages.find((e) => e.route === "/blog/");
const rl = registry.listWords;
const repo = new URL("../", import.meta.url);

test("NRD-622 AC5 SCblog-index-5: only /blog/ declares listWords, without words, and min > ownMax", () => {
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

test("NRD-622 AC1 SCblog-index-1: 8, 12 and 20 full cards give no failure", () => {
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

async function runCheck(html) {
  const dir = await mkdtemp(join(tmpdir(), "nrd622-"));
  try {
    await mkdir(join(dir, "scripts"));
    await cp(
      new URL("scripts/check-seo-17.mjs", repo),
      join(dir, "scripts/check-seo-17.mjs"),
    );
    await cp(new URL("scripts/lib", repo), join(dir, "scripts/lib"), {
      recursive: true,
    });
    await mkdir(join(dir, "dist/blog"), { recursive: true });
    await writeFile(join(dir, "dist/blog/index.html"), html);
    const r = spawnSync(
      process.execPath,
      [join(dir, "scripts/check-seo-17.mjs")],
      { encoding: "utf8" },
    );
    return {
      code: r.status,
      lines: r.stderr.split("\n").filter((l) => l.includes("/blog/:")),
    };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test("NRD-622 AC1 AC2 AC3 AC7: check-seo-17 reports word limits of /blog/ from the registry", async () => {
  const page = (o) => blogPage({ cardClass: rl.cardClass, ...o });
  const ok = await runCheck(
    page({ own: rl.ownMax, cards: Array(20).fill(rl.cardMax) }),
  );
  assert.deepEqual(
    ok.lines.filter((l) => /words|card/.test(l)),
    [],
  );
  const own = await runCheck(page({ own: rl.ownMax + 1, cards: [50] }));
  assert.equal(own.code, 1);
  assert.ok(
    own.lines.some((l) => /own words outside 1 post cards, max 130/.test(l)),
  );
  const card = await runCheck(page({ own: 100, cards: [rl.cardMax + 1] }));
  assert.ok(
    card.lines.some((l) => /post "post-1" card has 61 words, max 60/.test(l)),
  );
  const short = await runCheck(page({ own: 100, cards: [10] }));
  assert.ok(
    short.lines.some((l) => /110 visible words, expected at least 150/.test(l)),
  );
});

test("NRD-622 AC5 SCblog-index-5: the blog-index spec states the registry limits", async () => {
  const candidates = [
    "openspec/changes/nuriaromero-622-blog-word-limits/specs/blog-index/spec.md",
    "openspec/specs/blog-index/spec.md",
  ].filter((p) => existsSync(new URL(p, repo)));
  const spec = await readFile(new URL(candidates[0], repo), "utf8");
  const section = spec
    .split("### Requirement:")
    .find((s) => s.startsWith(" The blog index stays short"));
  assert.ok(section, "requirement found");
  for (const n of [rl.min, rl.ownMax, rl.cardMax])
    assert.match(section, new RegExp(`\\b${n}\\b`));
});
