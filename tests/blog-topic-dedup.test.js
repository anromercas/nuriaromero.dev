import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  STOPWORDS,
  topicTokens,
  coveredBy,
  dedupeCandidates,
  describeReason,
} from "../scripts/lib/topic-dedup.mjs";
import { readPosts } from "../scripts/lib/blog-posts.mjs";

const dir = new URL("./fixtures/blog-pipeline/dedup/", import.meta.url);
const owners = JSON.parse(readFileSync(new URL("owners.json", dir), "utf8"));
const candidate = (question, keyword = question) => ({
  key: question,
  question,
  keyword,
});
const context = (extra = {}) => ({
  owners: owners.keywordOwners,
  intents: owners.intentMatrix,
  posts: [],
  ...extra,
});

test("topicTokens drops stopwords, folds accents, sorts and dedupes", () => {
  assert.deepEqual(topicTokens("¿Cuánto cuesta el SEO local en Sevilla?"), [
    "cuanto",
    "cuesta",
    "local",
    "seo",
    "sevilla",
  ]);
  assert.ok(STOPWORDS.has("del") && !STOPWORDS.has("que"));
});

test("coveredBy: head term inside question, short form inside title", () => {
  assert.equal(
    coveredBy("¿Cuánto cuesta el SEO local en Sevilla?", "seo local sevilla"),
    true,
  );
  assert.equal(
    coveredBy(
      "¿Cuánto cuesta una página web?",
      "¿Cuánto cuesta una página web en Sevilla? Qué influye en el precio",
    ),
    true,
  );
});

test("coveredBy: one-token overlap and unrelated topics are not covered", () => {
  assert.equal(coveredBy("¿Qué es SEO?", "seo local sevilla"), false);
  assert.equal(
    coveredBy("¿Cómo funciona un chatbot?", "seo local sevilla"),
    false,
  );
});

test("owned head term is dropped with owned-intent", () => {
  const c = candidate("¿Cuánto cuesta el SEO local en Sevilla?");
  const { kept, dropped } = dedupeCandidates([c], context());
  assert.equal(kept.length, 0);
  assert.deepEqual(dropped[0].reason, {
    kind: "owned-intent",
    ref: "/seo-local-sevilla/",
    detail: "seo local sevilla",
  });
});

test("intentMatrix topic is dropped with owned-intent", () => {
  const c = candidate("¿Qué es el GEO?");
  const { dropped } = dedupeCandidates([c], context());
  assert.equal(dropped[0].reason.kind, "owned-intent");
  assert.equal(
    dropped[0].reason.ref,
    "/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/",
  );
});

test("NRD-538 criterion 2 blog-topic-dedup scenario «Published post»: published post drops a candidate, real titles", async () => {
  const posts = await readPosts(
    new URL("../src/content/blog", import.meta.url).pathname,
  );
  assert.ok(posts.length >= 4);
  const c = candidate("¿Cuánto cuesta una página web?");
  const { dropped } = dedupeCandidates([c], context({ posts }));
  assert.equal(dropped[0].reason.kind, "published-post");
  assert.equal(
    dropped[0].reason.ref,
    "/blog/cuanto-cuesta-una-pagina-web-en-sevilla/",
  );
});

test("NRD-538 criterion 1 blog-topic-dedup scenario «Draft drops a shortlist candidate with its file»: readPosts reads title, draft flag and repo-relative source, sorted by slug", async () => {
  const posts = await readPosts(new URL("posts", dir).pathname);
  assert.deepEqual(posts, [
    {
      slug: "borrador",
      title: "Cómo elegir hosting para una web pequeña",
      draft: true,
      source: "tests/fixtures/blog-pipeline/dedup/posts/borrador.md",
    },
    {
      slug: "publicado",
      title: "¿Cuánto cuesta mantener una web al año?",
      draft: false,
      source: "tests/fixtures/blog-pipeline/dedup/posts/publicado.md",
    },
  ]);
});

const hosting = "¿Cómo elegir un hosting para mi web?";

test("NRD-538 criterion 1 blog-topic-dedup scenario «Draft drops a shortlist candidate with its file»: draft post drops with draft-post and its file", async () => {
  const posts = await readPosts(new URL("posts", dir).pathname);
  const c = candidate(hosting);
  const { kept, dropped } = dedupeCandidates([c], context({ posts }));
  assert.equal(kept.length, 0);
  assert.deepEqual(dropped[0].reason, {
    kind: "draft-post",
    ref: "tests/fixtures/blog-pipeline/dedup/posts/borrador.md",
    detail: "Cómo elegir hosting para una web pequeña",
  });
});

test("NRD-538 criterion 3 blog-topic-dedup scenario «Free idea kept»: free idea is kept when no post covers it", async () => {
  const posts = await readPosts(new URL("posts", dir).pathname);
  const c = candidate("¿Qué es un chatbot para una clínica?");
  const { kept, dropped } = dedupeCandidates([c], context({ posts }));
  assert.equal(dropped.length, 0);
  assert.deepEqual(kept, [c]);
});

test("NRD-538 criterion 4 blog-topic-dedup scenario «Draft wins over a settled queued idea»: draft wins over a settled queued idea", async () => {
  const posts = await readPosts(new URL("posts", dir).pathname);
  const queue = {
    ideas: [
      { id: "i-9", question: hosting, keyword: "hosting", status: "en curso" },
    ],
  };
  const { dropped } = dedupeCandidates(
    [candidate(hosting)],
    context({ posts, queue }),
  );
  assert.equal(dropped[0].reason.kind, "draft-post");
  assert.equal(
    dropped[0].reason.ref,
    "tests/fixtures/blog-pipeline/dedup/posts/borrador.md",
  );
});

test("NRD-538 criterion 2 blog-topic-dedup scenario «Published post wins over a draft»: published post wins over a draft covering the same candidate", () => {
  const posts = [
    {
      slug: "a-draft",
      title: "Cómo elegir hosting web",
      draft: true,
      source: "src/content/blog/a-draft.md",
    },
    {
      slug: "zeta",
      title: "Cómo elegir hosting web",
      draft: false,
      source: "src/content/blog/zeta.md",
    },
  ];
  const { dropped } = dedupeCandidates(
    [candidate(hosting)],
    context({ posts }),
  );
  assert.equal(dropped[0].reason.kind, "published-post");
  assert.equal(dropped[0].reason.ref, "/blog/zeta/");
});

test("NRD-538 criterion 6 blog-topic-dedup scenario «Ambiguous draft flag counts as a draft»: ambiguous draft flags read through readPosts drop with draft-post, never published-post", async () => {
  const folder = mkdtempSync(join(tmpdir(), "dedup-posts-"));
  const flags = {
    quoted: 'draft: "true"',
    capital: "draft: True",
    twice: "draft: false\ndraft: false",
  };
  for (const [name, line] of Object.entries(flags))
    writeFileSync(
      join(folder, `${name}.md`),
      `---\ntitle: Cómo elegir hosting web\n${line}\n---\n\nCuerpo.\n`,
    );
  writeFileSync(
    join(folder, "none.md"),
    "---\ntitle: Otra cosa distinta\n---\n\nCuerpo.\n",
  );
  writeFileSync(
    join(folder, "off.md"),
    "---\ntitle: Tercer tema aparte\ndraft: false\n---\n\nCuerpo.\n",
  );
  const posts = await readPosts(folder, { root: folder });
  const bySlug = Object.fromEntries(posts.map((p) => [p.slug, p]));
  for (const name of Object.keys(flags)) assert.equal(bySlug[name].draft, true);
  assert.equal(bySlug.none.draft, false);
  assert.equal(bySlug.off.draft, false);
  assert.equal(bySlug.none.source, "none.md");
  const { dropped } = dedupeCandidates(
    [candidate(hosting)],
    context({ posts }),
  );
  assert.equal(dropped[0].reason.kind, "draft-post");
});

test("NRD-566 criterion 3: quoted draft key or BOM reads as draft with the right title and drops the idea with draft-post", async () => {
  const folder = mkdtempSync(join(tmpdir(), "dedup-posts-"));
  const body = (line) =>
    `---\ntitle: Cómo elegir hosting web\n${line}\n---\n\nCuerpo.\n`;
  writeFileSync(join(folder, "double.md"), body('"draft": true'));
  writeFileSync(join(folder, "single.md"), body("'draft': true"));
  writeFileSync(join(folder, "bom.md"), `﻿${body("draft: true")}`);
  writeFileSync(
    join(folder, "ok.md"),
    `﻿---\ntitle: Tercer tema aparte\ndraft: false\n---\n\nCuerpo.\n`,
  );
  const posts = await readPosts(folder, { root: folder });
  const bySlug = Object.fromEntries(posts.map((p) => [p.slug, p]));
  for (const name of ["double", "single", "bom"]) {
    assert.equal(bySlug[name].draft, true, name);
    assert.equal(bySlug[name].title, "Cómo elegir hosting web", name);
    assert.equal(bySlug[name].source, `${name}.md`);
  }
  assert.equal(bySlug.ok.draft, false);
  assert.equal(bySlug.ok.title, "Tercer tema aparte");
  // One run per post so each one shows its own outcome, not just the first by slug.
  for (const name of ["double", "single", "bom"]) {
    const { dropped } = dedupeCandidates(
      [candidate(hosting)],
      context({ posts: [bySlug[name]] }),
    );
    assert.equal(dropped[0].reason.kind, "draft-post", name);
    assert.equal(dropped[0].reason.ref, `${name}.md`, name);
    assert.equal(
      describeReason(dropped[0].reason),
      `Ya tiene un borrador en ${name}.md`,
      name,
    );
  }
});
