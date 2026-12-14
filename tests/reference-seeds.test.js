import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { normaliseKeywordData } from "../scripts/lib/keyword-data.mjs";
import {
  DEFAULT_REFERENCES_PATH,
  parseReferences,
  readReferences,
  parseSeedFile,
  matchSeeds,
  sameSite,
} from "../scripts/lib/reference-seeds.mjs";

const dir = new URL("./fixtures/blog-pipeline/references/", import.meta.url);
const load = (name) => JSON.parse(readFileSync(new URL(name, dir), "utf8"));
const references = () => parseReferences(load("referencias.json"));
const dataset = () =>
  normaliseKeywordData(load("export-seed-volume.json"), {
    file: "export-seed-volume.json",
  });
const seed = (keyword) => ({
  blog: "danillamazares",
  date: "2026-11-30",
  title: "T",
  url: "https://danillamazares.com/blog/t/",
  keyword,
});

test("repository list validates with danillamazares first", async () => {
  const list = await readReferences(DEFAULT_REFERENCES_PATH);
  assert.equal(list.blogs[0].id, "danillamazares");
  assert.equal(list.blogs[0].url, "https://danillamazares.com/blog/");
});

test("parseReferences rejects bad blogs naming the index and field", () => {
  const bad = (blog) =>
    parseReferences({
      version: 1,
      blogs: [load("referencias.json").blogs[0], blog],
    });
  const ok = { ...load("referencias.json").blogs[0], id: "otro" };
  assert.throws(() => bad({ ...ok, url: "http://x.es/blog/" }), /blog 1: url/);
  assert.throws(() => bad({ ...ok, url: "https://x.es/blog" }), /blog 1: url/);
  assert.throws(() => bad({ ...ok, id: "Mal Id" }), /blog 1: id/);
  assert.throws(
    () => bad({ ...ok, id: "danillamazares" }),
    /blog 1: id: duplicate/,
  );
  assert.throws(() => bad({ ...ok, added: "ayer" }), /blog 1: added/);
  assert.throws(() => parseReferences({ version: 2, blogs: [] }), /version/);
});

test("a valid seed file carries its url and date (NRD-565 AC1, SCblog-idea-queue-1)", () => {
  const { seeds, rejected } = parseSeedFile(
    load("seeds-ok.json"),
    references(),
    "seeds-ok.json",
  );
  assert.equal(seeds.length, 1);
  assert.deepEqual(rejected, []);
  assert.equal(
    seeds[0].url,
    "https://danillamazares.com/blog/seo-restaurantes/",
  );
  assert.equal(seeds[0].date, "2026-11-30");
  assert.equal(seeds[0].blog, "danillamazares");
  assert.equal(seeds[0].keyword, "seo para restaurantes en sevilla");
});

test("sameSite accepts any path on the blog's host, www ignored (NRD-565 AC1, SCblog-idea-queue-3)", () => {
  const blog = "https://danillamazares.com/blog/";
  assert.equal(
    sameSite("https://danillamazares.com/como-hacer-seo-local/", blog),
    true,
  );
  assert.equal(sameSite("https://www.danillamazares.com/x/", blog), true);
  assert.equal(sameSite("http://danillamazares.com/x/", blog), false);
  assert.equal(sameSite("https://otro.example/blog/b/", blog), false);
  assert.equal(sameSite("not a url", blog), false);
});

test("a foreign URL is rejected with its index and URL, the rest enter (NRD-565 AC2, SCblog-idea-queue-2)", () => {
  const { seeds, rejected } = parseSeedFile(
    load("seeds-foreign-url.json"),
    references(),
    "seeds-foreign-url.json",
  );
  assert.equal(seeds.length, 1);
  assert.equal(rejected.length, 1);
  assert.equal(rejected[0].index, 1);
  assert.equal(rejected[0].url, "https://otro.example/blog/b/");
  assert.match(rejected[0].reason, /otro sitio/);
});

test("an extra field is rejected naming it and never copying its text (NRD-565 AC2, SCblog-idea-queue-2)", () => {
  const { seeds, rejected } = parseSeedFile(
    load("seeds-extra-field.json"),
    references(),
    "seeds-extra-field.json",
  );
  assert.equal(seeds.length, 0);
  assert.equal(rejected.length, 1);
  assert.match(rejected[0].reason, /excerpt/);
  assert.doesNotMatch(JSON.stringify(rejected), /texto copiado/);
});

test("an empty, blank or non-text keyword rejects the post, the rest enter (NRD-565 AC2, SCblog-idea-queue-8)", () => {
  const url = "https://danillamazares.com/x/";
  const { seeds, rejected } = parseSeedFile(
    {
      ...load("seeds-ok.json"),
      posts: [
        { title: "Bien", url, keyword: "seo local" },
        { title: "Vacía", url, keyword: "" },
        { title: "Blanca", url, keyword: "   " },
        { title: "Número", url, keyword: 5 },
      ],
    },
    references(),
    "s.json",
  );
  assert.equal(seeds.length, 1);
  assert.deepEqual(
    rejected.map((r) => r.index),
    [1, 2, 3],
  );
  for (const r of rejected) assert.equal(r.reason, "palabra clave vacía");
});

test("only a leading www. is ignored, a subdomain is another site (NRD-565 AC2, SCblog-idea-queue-10)", () => {
  const blog = "https://danillamazares.com/blog/";
  assert.equal(sameSite("https://www.danillamazares.com/x/", blog), true);
  assert.equal(sameSite("https://blog.danillamazares.com/x/", blog), false);
  const { seeds, rejected } = parseSeedFile(
    {
      ...load("seeds-ok.json"),
      posts: [{ title: "Sub", url: "https://blog.danillamazares.com/x/" }],
    },
    references(),
    "s.json",
  );
  assert.equal(seeds.length, 0);
  assert.match(rejected[0].reason, /otro sitio/);
});

test("file-level problems still throw naming the file (NRD-565 AC2, SCblog-idea-queue-6)", () => {
  assert.throws(
    () =>
      parseSeedFile(
        { ...load("seeds-ok.json"), blog: "nadie" },
        references(),
        "s.json",
      ),
    /s\.json: blog/,
  );
  assert.throws(
    () =>
      parseSeedFile(
        { ...load("seeds-ok.json"), version: 2 },
        references(),
        "s.json",
      ),
    /s\.json: version/,
  );
});

test("reference-seeds.mjs imports only node: and relative modules and never fetches (NRD-565 AC4, SCblog-idea-queue-7)", () => {
  const source = readFileSync(
    fileURLToPath(
      new URL("../scripts/lib/reference-seeds.mjs", import.meta.url),
    ),
    "utf8",
  );
  const specifiers = [...source.matchAll(/^import .*? from "([^"]+)";/gms)].map(
    (m) => m[1],
  );
  assert.ok(specifiers.length > 0);
  for (const spec of specifiers) assert.match(spec, /^(node:|\.\.?\/)/, spec);
  assert.doesNotMatch(source, /fetch\(/);
});

test("matchSeeds: measured seed carries its reference", () => {
  const { measured, pending } = matchSeeds(
    [seed("seo para restaurantes en sevilla")],
    [dataset()],
  );
  assert.equal(pending.length, 0);
  const { candidate } = measured[0];
  assert.equal(candidate.volume, 30);
  assert.deepEqual(candidate.reference, {
    url: "https://danillamazares.com/blog/t/",
    date: "2026-11-30",
  });
  assert.deepEqual(candidate.sources, [
    { name: "dataforseo:keyword-overview", date: "2026-11-30" },
  ]);
  assert.equal(candidate.question, "¿Seo para restaurantes en sevilla?");
});

test("matchSeeds: absent, null volume, or is not in an export are pending", () => {
  const { measured, pending } = matchSeeds(
    [
      seed("seo para fontaneros en sevilla"),
      seed("seo para abogados en sevilla"),
      { ...seed(undefined), keyword: undefined },
    ],
    [dataset()],
  );
  assert.equal(measured.length, 0);
  assert.equal(pending.length, 3);
});

test("matchSeeds: a brand seed is excluded with its reason, not pending", () => {
  const result = matchSeeds(
    [seed("nuria romero seo curso sevilla")],
    [dataset()],
  );
  assert.equal(result.measured.length, 0);
  assert.equal(result.pending.length, 0);
  assert.equal(result.excluded.length, 1);
  assert.deepEqual(result.excluded[0].reason, {
    kind: "brand",
    term: "nuria romero",
  });
});

test("matchSeeds: a commercial intent is excluded with its reason", () => {
  const result = matchSeeds([seed("agencia seo para clinicas")], [dataset()]);
  assert.equal(result.measured.length, 0);
  assert.equal(result.excluded[0].reason.kind, "intent");
});
