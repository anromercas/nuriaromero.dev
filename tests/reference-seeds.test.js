import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normaliseKeywordData } from "../scripts/lib/keyword-data.mjs";
import {
  DEFAULT_REFERENCES_PATH,
  parseReferences,
  readReferences,
  parseSeedFile,
  matchSeeds,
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

test("a valid seed file carries its url and date", () => {
  const seeds = parseSeedFile(
    load("seeds-ok.json"),
    references(),
    "seeds-ok.json",
  );
  assert.equal(seeds.length, 1);
  assert.equal(
    seeds[0].url,
    "https://danillamazares.com/blog/seo-restaurantes/",
  );
  assert.equal(seeds[0].date, "2026-11-30");
  assert.equal(seeds[0].blog, "danillamazares");
  assert.equal(seeds[0].keyword, "seo para restaurantes en sevilla");
});

test("a foreign URL or an extra field fails naming file and entry", () => {
  assert.throws(
    () =>
      parseSeedFile(
        load("seeds-foreign-url.json"),
        references(),
        "seeds-foreign-url.json",
      ),
    /seeds-foreign-url\.json: post 1: /,
  );
  assert.throws(
    () =>
      parseSeedFile(
        load("seeds-extra-field.json"),
        references(),
        "seeds-extra-field.json",
      ),
    /seeds-extra-field\.json: post 0: .*excerpt/,
  );
  assert.throws(
    () =>
      parseSeedFile(
        { ...load("seeds-ok.json"), blog: "nadie" },
        references(),
        "s.json",
      ),
    /s\.json: blog/,
  );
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
