import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  normaliseKeywordData,
  isQuestion,
} from "../scripts/lib/keyword-data.mjs";
import {
  PILLARS,
  PILLAR_RULES,
  classifyTopic,
} from "../scripts/lib/blog-pillars.mjs";
import { shortlistTopics } from "../scripts/lib/topic-shortlist.mjs";
import {
  admissionOf,
  describeExclusion,
  INFORMATIONAL_HEADS,
  BRAND_TERMS,
} from "../scripts/lib/topic-intent.mjs";

const dir = new URL("./fixtures/blog-pipeline/", import.meta.url);
const path = (name) => new URL(name, dir).pathname;
const json = (name) => JSON.parse(readFileSync(path(name), "utf8"));

const normalized = () => normaliseKeywordData(json("keywords-normalized.json"));
const ads = () =>
  normaliseKeywordData(json("dataforseo-ads-volume.json"), {
    date: "2026-11-18",
  });
const labs = () => normaliseKeywordData(json("dataforseo-labs.json"));
const paa = () => normaliseKeywordData(json("dataforseo-serp-paa.json"));
const gsc = () =>
  normaliseKeywordData(json("gsc-queries.json"), { date: "2026-11-19" });

test("normalized export keeps source, date and items", () => {
  const d = normalized();
  assert.equal(d.source, "dataforseo:keyword-ideas");
  assert.equal(d.date, "2026-11-16");
  assert.equal(d.items.length, 3);
  assert.equal(d.items[2].kind, "client-question");
  assert.equal(d.items[1].question, null);
  assert.equal(d.items[0].volume, 90);
});

test("normalized export rejects items without keyword or question", () => {
  assert.throws(
    () =>
      normaliseKeywordData(
        { source: "x", date: "2026-11-16", items: [{ kind: "keyword" }] },
        { file: "a.json" },
      ),
    /a\.json/,
  );
});

test("DataForSEO Ads volume envelope", () => {
  const d = ads();
  assert.equal(d.source, "dataforseo:google_ads/search_volume/live");
  assert.equal(d.date, "2026-11-18");
  assert.deepEqual(
    d.items.map((i) => [i.kind, i.keyword, i.volume]),
    [
      ["keyword", "cuanto cuesta una tienda online", 110],
      ["keyword", "tienda online sevilla", 500],
    ],
  );
});

test("DataForSEO Ads envelope without a date throws", () => {
  assert.throws(
    () => normaliseKeywordData(json("dataforseo-ads-volume.json")),
    /date/,
  );
});

test("DataForSEO Labs envelope carries volume, difficulty and intent", () => {
  const d = labs();
  assert.equal(d.source, "dataforseo:google/keyword_suggestions/live");
  assert.equal(d.date, "2026-11-16");
  assert.deepEqual(d.items[0], {
    kind: "keyword",
    keyword: "como hago que chatgpt recomiende mi negocio",
    question: null,
    volume: 40,
    difficulty: 20,
    intent: "informational",
  });
  assert.equal(d.items.length, 3);
});

test("DataForSEO SERP envelope yields People Also Ask questions", () => {
  const d = paa();
  assert.equal(d.date, "2026-11-17");
  assert.deepEqual(d.items, [
    {
      kind: "paa",
      keyword: "que es el seo local",
      question: "¿Qué es el SEO local?",
      volume: null,
      difficulty: null,
      intent: null,
    },
  ]);
});

test("Search Console response needs the date option", () => {
  const d = gsc();
  assert.equal(d.source, "gsc");
  assert.equal(d.date, "2026-11-19");
  assert.equal(d.items[0].kind, "gsc");
  assert.equal(d.items[0].keyword, "como aparecer en google maps");
  assert.equal(d.items[0].volume, null);
  assert.equal(d.items[0].impressions, 120);
  assert.throws(
    () => normaliseKeywordData(json("gsc-queries.json"), { file: "g.json" }),
    /g\.json/,
  );
});

test("an unknown shape throws naming the file", () => {
  assert.throws(
    () => normaliseKeywordData(json("unknown-shape.json"), { file: "u.json" }),
    /unknown keyword-data shape: u\.json/,
  );
});

test("isQuestion", () => {
  for (const q of [
    "¿Qué es el SEO local?",
    "seo local?",
    "como aparecer en google maps",
    "Cuánto cuesta una web",
    "por qué mi web no sale",
    "merece la pena una tienda online",
    "es seguro vender por internet",
  ])
    assert.equal(isQuestion(q), true, q);
  for (const q of ["tienda online sevilla", "comercial", "escuela seo"])
    assert.equal(isQuestion(q), false, q);
});

test("classifyTopic follows the ordered rules", () => {
  const cases = [
    ["¿Cómo hago que ChatGPT recomiende mi negocio?", "seo", "/seo-para-ia/"],
    ["¿Qué es el SEO local?", "seo", "/seo-local-sevilla/"],
    ["¿Cuánto cuesta una tienda online?", "web", "/tienda-online-sevilla/"],
    ["¿Cómo automatizar facturas con n8n?", "servicios", "/automatizaciones/"],
    [
      "¿Qué es una aplicación web?",
      "servicios",
      "/desarrollo-software-medida/",
    ],
    ["¿Qué es un chatbot?", "ia", "/inteligencia-artificial/"],
    ["¿Cuánto cuesta una página web?", "web", "/diseno-web-sevilla/"],
  ];
  for (const [text, pillar, target] of cases)
    assert.deepEqual(classifyTopic(text), { pillar, target }, text);
  assert.equal(classifyTopic("¿Qué tiempo hace en Sevilla?"), null);
});

test("classifyTopic matches whole words only", () => {
  assert.equal(classifyTopic("¿Qué es un geografo?"), null);
  assert.equal(classifyTopic("¿Qué es la ciudad?"), null);
});

test("pillar table is complete and uses known pillars", () => {
  const ids = PILLARS.map((p) => p.id);
  assert.deepEqual(ids, ["seo", "web", "ia", "servicios"]);
  assert.equal(PILLAR_RULES.length, 7);
  for (const rule of PILLAR_RULES) assert.ok(ids.includes(rule.pillar));
});

test("non-question keywords are skipped and counted", () => {
  const r = shortlistTopics([ads()]);
  assert.deepEqual(
    r.candidates.map((c) => c.key),
    ["cuanto cuesta una tienda online"],
  );
  assert.equal(r.skipped.notQuestion, 1);
});

test("duplicates across exports merge with max volume and every source", () => {
  const r = shortlistTopics([normalized(), ads()]);
  const c = r.candidates.find(
    (x) => x.key === "cuanto cuesta una tienda online",
  );
  assert.equal(c.volume, 110);
  assert.equal(c.difficulty, 30);
  assert.equal(c.intent, "commercial");
  assert.equal(c.question, "¿Cuánto cuesta una tienda online?");
  assert.deepEqual(c.sources, [
    { name: "dataforseo:keyword-ideas", date: "2026-11-16" },
    { name: "dataforseo:google_ads/search_volume/live", date: "2026-11-18" },
  ]);
  assert.equal(r.candidates.filter((x) => x.key === c.key).length, 1);
});

test("mixed exports: fields, pillars and order", () => {
  const r = shortlistTopics([normalized(), ads(), labs(), paa(), gsc()]);
  assert.deepEqual(
    r.candidates.map((c) => c.key),
    [
      "cuanto cuesta una tienda online",
      "como hago que chatgpt recomiende mi negocio",
      "como aparecer en google maps",
      "como se si mi web sale en google",
      "que es el seo local",
      "que tiempo hace en sevilla",
    ],
  );
  assert.equal(r.skipped.notQuestion, 3);
  const [shop, geo, maps, , seoLocal, weather] = r.candidates;
  assert.equal(shop.pillar, "web");
  assert.equal(shop.target, "/tienda-online-sevilla/");
  assert.equal(geo.pillar, "seo");
  assert.equal(geo.target, "/seo-para-ia/");
  assert.equal(geo.question, "¿Como hago que chatgpt recomiende mi negocio?");
  assert.equal(maps.kind, "gsc");
  assert.equal(seoLocal.kind, "paa");
  assert.deepEqual(seoLocal.sources, [
    { name: "dataforseo:google/organic/live/advanced", date: "2026-11-17" },
  ]);
  assert.equal(weather.pillar, null);
  assert.equal(weather.target, null);
  assert.equal(weather.fit, 0);
  assert.equal(weather.volume, 5000);
  for (const c of r.candidates) assert.ok(c.sources.length >= 1);
});

test("limit keeps the first candidates", () => {
  const r = shortlistTopics([normalized(), ads(), labs(), paa(), gsc()], {
    limit: 2,
  });
  assert.equal(r.candidates.length, 2);
});

const cli = (...args) =>
  spawnSync(process.execPath, [
    fileURLToPath(new URL("../scripts/blog-shortlist.mjs", import.meta.url)),
    ...args,
  ]);

test("CLI prints the markdown table and the skipped summary", () => {
  const r = cli(
    path("keywords-normalized.json"),
    path("dataforseo-ads-volume.json"),
    "--date",
    "2026-11-18",
  );
  assert.equal(r.status, 0);
  const out = r.stdout.toString();
  assert.match(
    out,
    /\| # \| Pregunta \| Palabra clave \| Volumen \| Dificultad \| Pilar \| Página destino \| Fuente \|/,
  );
  assert.match(out, /¿Cuánto cuesta una tienda online\?/);
  assert.match(out, /\| 110 \| 30 \|/);
  assert.match(out, /sin dato/);
  assert.match(out, /### Fuera por intención\n\n\| Palabra clave \| Motivo \|/);
  assert.match(
    out,
    /\| tienda online sevilla \| Sin forma de pregunta ni intención informativa \|/,
  );
});

test("CLI output is byte-identical across runs", () => {
  const args = [
    path("keywords-normalized.json"),
    path("dataforseo-labs.json"),
    path("dataforseo-serp-paa.json"),
    path("gsc-queries.json"),
    "--date",
    "2026-11-19",
  ];
  const a = cli(...args);
  const b = cli(...args);
  assert.equal(a.status, 0);
  assert.equal(a.stdout.toString(), b.stdout.toString());
});

test("CLI --json prints candidates and skipped", () => {
  const r = cli(path("dataforseo-labs.json"), "--json", "--limit", "1");
  assert.equal(r.status, 0);
  const out = JSON.parse(r.stdout.toString());
  assert.equal(out.candidates.length, 1);
  assert.equal(out.skipped.notQuestion, 1);
});

test("CLI fails on an unknown shape naming the file and prints no candidates", () => {
  const r = cli(path("keywords-normalized.json"), path("unknown-shape.json"));
  assert.equal(r.status, 1);
  assert.equal(r.stdout.toString(), "");
  assert.match(r.stderr.toString(), /unknown-shape\.json/);
});

test("CLI fails on Search Console without --date and on unreadable files", () => {
  assert.equal(cli(path("gsc-queries.json")).status, 1);
  assert.equal(cli(path("missing.json")).status, 1);
  assert.equal(cli().status, 2);
});

// --- NRD-386: saved exports as the SEO runs write them -------------------

const savedDir = new URL("./fixtures/blog-pipeline/saved/", import.meta.url);
const saved = (name) => new URL(name, savedDir).pathname;
const savedJson = (name) => JSON.parse(readFileSync(saved(name), "utf8"));
const NRD97 = "2026-11-15-NRD-97";

test("condensed SERP export as saved: PAA questions dated from the folder", () => {
  const d = normaliseKeywordData(savedJson(`${NRD97}/call01-serp.json`), {
    file: "call01-serp.json",
    folder: NRD97,
  });
  assert.equal(d.source, "dataforseo:serp_organic_live_advanced");
  assert.equal(d.date, "2026-11-15");
  assert.deepEqual(
    d.items.map((i) => [i.kind, i.question, i.keyword]),
    [
      ["paa", "¿Qué es un servicio SEO?", "que es un servicio seo"],
      [
        "paa",
        "¿Cuáles son los 4 pilares del SEO?",
        "cuales son los 4 pilares del seo",
      ],
    ],
  );
});

test("--date wins over the folder date", () => {
  const d = normaliseKeywordData(savedJson(`${NRD97}/call01-serp.json`), {
    date: "2026-11-20",
    folder: NRD97,
  });
  assert.equal(d.date, "2026-11-20");
});

test("condensed overview export: volume, difficulty and intent", () => {
  const d = normaliseKeywordData(savedJson(`${NRD97}/call02-overview.json`), {
    folder: NRD97,
  });
  assert.equal(d.source, "dataforseo:dataforseo_labs_google_keyword_overview");
  assert.deepEqual(d.items[2], {
    kind: "keyword",
    keyword: "automatización de procesos con ia",
    question: null,
    volume: 260,
    difficulty: null,
    intent: "informational",
  });
  assert.equal(d.items[1].difficulty, 22);
  assert.equal(d.items[1].intent, "navigational");
});

test("condensed Ads volume export keeps null volumes", () => {
  const d = normaliseKeywordData(savedJson(`${NRD97}/call05-ads-volume.json`), {
    folder: NRD97,
  });
  assert.deepEqual(
    d.items.map((i) => [i.keyword, i.volume, i.intent]),
    [
      ["plan seo sevilla", null, null],
      ["presupuesto seo sevilla", 10, null],
    ],
  );
});

test("condensed error and topic-less calls give no items and a notice", () => {
  const failed = normaliseKeywordData(savedJson(`${NRD97}/call10-error.json`), {
    file: "call10-error.json",
    folder: NRD97,
  });
  assert.deepEqual(failed.items, []);
  assert.match(failed.notice, /call10-error\.json/);
  assert.match(failed.notice, /failed/);
  const bulk = normaliseKeywordData(
    savedJson(`${NRD97}/call06-bulk-difficulty.json`),
    { file: "call06-bulk-difficulty.json", folder: NRD97 },
  );
  assert.deepEqual(bulk.items, []);
  assert.match(bulk.notice, /call06-bulk-difficulty\.json/);
  assert.match(bulk.notice, /dataforseo_labs_bulk_keyword_difficulty/);
});

test("condensed export without a date source fails naming the file", () => {
  assert.throws(
    () =>
      normaliseKeywordData(savedJson(`${NRD97}/call01-serp.json`), {
        file: "call01-serp.json",
      }),
    /call01-serp\.json/,
  );
  assert.throws(
    () =>
      normaliseKeywordData(savedJson(`${NRD97}/call01-serp.json`), {
        file: "call01-serp.json",
        folder: "notes",
      }),
    /call01-serp\.json/,
  );
});

test("condensed export of an unknown endpoint with keywords names file and endpoint", () => {
  assert.throws(
    () =>
      normaliseKeywordData(
        {
          endpoint: "mystery_endpoint",
          status: "20000 Ok.",
          returned: [{ keyword: "x" }],
        },
        { file: "m.json", folder: NRD97 },
      ),
    /m\.json.*mystery_endpoint/,
  );
});

test("bare Labs Keyword Ideas result", () => {
  const d = normaliseKeywordData(
    savedJson("2026-11-29-ideas/labs-keyword-ideas.json"),
    {
      folder: "2026-11-29-ideas",
    },
  );
  assert.equal(d.source, "dataforseo:labs");
  assert.equal(d.date, "2026-11-29");
  assert.deepEqual(
    d.items.map((i) => [i.keyword, i.volume, i.difficulty, i.intent]),
    [
      ["diferencia entre seo y sem", 590, 31, "informational"],
      ["estrategias de marketing para restaurantes", 210, 24, null],
      ["tienda online sevilla", 500, 40, "commercial"],
      ["plux digital", 70, 5, "navigational"],
    ],
  );
});

test("bare Labs Related Keywords result reads keyword_data", () => {
  const d = normaliseKeywordData(
    savedJson("2026-11-29-ideas/labs-related-keywords.json"),
    { folder: "2026-11-29-ideas" },
  );
  assert.deepEqual(
    d.items.map((i) => [i.keyword, i.volume, i.difficulty, i.intent]),
    [
      ["que es el seo y el sem", 90, 28, "informational"],
      ["diferencia entre seo y sem", 590, 31, "informational"],
    ],
  );
});

test("Related Keywords inside the API envelope read keyword_data", () => {
  const d = normaliseKeywordData(
    savedJson("2026-11-29-ideas/labs-related-keywords-envelope.json"),
  );
  assert.equal(d.source, "dataforseo:google/related_keywords/live");
  assert.equal(d.date, "2026-11-29");
  assert.deepEqual(
    d.items.map((i) => [i.keyword, i.volume, i.difficulty, i.intent]),
    [["que es el seo y el sem", 90, 28, "informational"]],
  );
});

test("CLI reads saved exports as they are, dates them from the folder and names skipped files", () => {
  const r = cli(
    saved(`${NRD97}/call01-serp.json`),
    saved(`${NRD97}/call02-overview.json`),
    saved(`${NRD97}/call06-bulk-difficulty.json`),
    saved(`${NRD97}/call10-error.json`),
  );
  assert.equal(r.status, 0);
  const out = r.stdout.toString();
  assert.match(out, /¿Qué es un servicio SEO\?/);
  assert.match(out, /dataforseo:serp_organic_live_advanced \(2026-11-15\)/);
  const err = r.stderr.toString();
  assert.match(err, /call10-error\.json: skipped, the call failed/);
  assert.match(
    err,
    /call06-bulk-difficulty\.json: skipped, dataforseo_labs_bulk_keyword_difficulty has no keywords to propose/,
  );
});

test("CLI fails on a condensed export outside a dated folder without --date", () => {
  const r = cli(
    path("dataforseo-serp-paa.json").replace(
      "dataforseo-serp-paa",
      "unknown-shape",
    ),
  );
  assert.equal(r.status, 1);
});

// --- NRD-386: informational admission --------------------------------------

const ideas = () => [
  normaliseKeywordData(savedJson("2026-11-29-ideas/labs-keyword-ideas.json"), {
    folder: "2026-11-29-ideas",
  }),
  normaliseKeywordData(
    savedJson("2026-11-29-ideas/labs-related-keywords.json"),
    { folder: "2026-11-29-ideas" },
  ),
];

test("admit informational keeps informational keywords without question form", () => {
  const r = shortlistTopics(ideas(), { admit: "informational" });
  const keys = r.candidates.map((c) => c.key);
  assert.ok(keys.includes("diferencia entre seo y sem"));
  assert.ok(keys.includes("estrategias de marketing para restaurantes"));
  assert.ok(keys.includes("que es el seo y el sem"));
  const diff = r.candidates.find((c) => c.key === "diferencia entre seo y sem");
  assert.equal(diff.question, "¿Diferencia entre seo y sem?");
  assert.equal(diff.volume, 590);
  assert.deepEqual(diff.variants, []);
});

test("admit informational excludes commercial and brand keywords with their reason", () => {
  const r = shortlistTopics(ideas(), { admit: "informational" });
  const keys = r.candidates.map((c) => c.key);
  assert.ok(!keys.includes("tienda online sevilla"));
  assert.ok(!keys.includes("plux digital"));
  assert.deepEqual(r.skipped.excluded, [
    { keyword: "plux digital", reason: { kind: "brand", term: "plux" } },
    {
      keyword: "tienda online sevilla",
      reason: { kind: "intent", intent: "commercial" },
    },
  ]);
  assert.equal(r.skipped.notQuestion, 2);
});

test("admissionOf covers question, intent, head word and no-signal", () => {
  const kw = (keyword, intent = null, kind = "keyword") => ({
    kind,
    keyword,
    question: null,
    intent,
  });
  assert.deepEqual(admissionOf(kw("tipos de seo"), "informational"), {
    admitted: true,
  });
  assert.deepEqual(
    admissionOf(kw("tipos de seo", "commercial"), "informational"),
    { admitted: false, reason: { kind: "intent", intent: "commercial" } },
  );
  assert.deepEqual(
    admissionOf(
      kw("paginas web sevilla", "navigational (foreign: commercial)"),
      "informational",
    ),
    { admitted: false, reason: { kind: "intent", intent: "navigational" } },
  );
  assert.deepEqual(admissionOf(kw("paginas web sevilla"), "informational"), {
    admitted: false,
    reason: { kind: "no-signal" },
  });
  assert.deepEqual(
    admissionOf(kw("que es el seo", "commercial"), "informational"),
    {
      admitted: true,
    },
  );
  assert.deepEqual(admissionOf(kw("que es el seo", null, "paa"), "question"), {
    admitted: true,
  });
  assert.deepEqual(
    admissionOf(kw("tipos de seo", "informational"), "question"),
    {
      admitted: false,
      reason: { kind: "no-signal" },
    },
  );
  assert.ok(INFORMATIONAL_HEADS.includes("diferencia"));
  assert.ok(BRAND_TERMS.includes("nuria romero"));
});

test("describeExclusion words every reason in Spanish", () => {
  assert.equal(
    describeExclusion({ kind: "intent", intent: "commercial" }),
    "Intención comercial (no informativa)",
  );
  assert.equal(
    describeExclusion({ kind: "intent", intent: "transactional" }),
    "Intención transaccional (no informativa)",
  );
  assert.equal(
    describeExclusion({ kind: "intent", intent: "navigational" }),
    "Intención navegacional (no informativa)",
  );
  assert.equal(
    describeExclusion({ kind: "brand", term: "plux" }),
    "Marca: «plux»",
  );
  assert.equal(
    describeExclusion({ kind: "no-signal" }),
    "Sin forma de pregunta ni intención informativa",
  );
});

test("default admit keeps today's rule and every candidate carries variants", () => {
  const r = shortlistTopics(ideas());
  assert.deepEqual(
    r.candidates.map((c) => c.key),
    ["que es el seo y el sem"],
  );
  assert.equal(r.skipped.notQuestion, 4);
  assert.deepEqual(r.candidates[0].variants, []);
  const mixed = shortlistTopics([normalized(), ads(), labs(), paa(), gsc()]);
  assert.equal(mixed.skipped.notQuestion, 3);
});

test("CLI --json keeps candidates, dropped, skipped.notQuestion and adds variants and excluded", () => {
  const r = cli(
    saved("2026-11-29-ideas/labs-keyword-ideas.json"),
    saved("2026-11-29-ideas/labs-related-keywords.json"),
    "--json",
  );
  assert.equal(r.status, 0);
  const out = JSON.parse(r.stdout.toString());
  assert.ok(Array.isArray(out.candidates));
  assert.ok(Array.isArray(out.dropped));
  assert.equal(typeof out.skipped.notQuestion, "number");
  assert.deepEqual(
    out.skipped.excluded.map((e) => e.keyword),
    ["plux digital", "tienda online sevilla"],
  );
  assert.equal(out.candidates.length, 2);
  for (const c of out.candidates) assert.ok(Array.isArray(c.variants));
});

test("CLI markdown lists keywords left out by intent with their reason", () => {
  const r = cli(saved("2026-11-29-ideas/labs-keyword-ideas.json"));
  assert.equal(r.status, 0);
  const out = r.stdout.toString();
  assert.match(out, /¿Diferencia entre seo y sem\?/);
  assert.match(
    out,
    /### Fuera por intención\n\n\| Palabra clave \| Motivo \|\n\| --- \| --- \|/,
  );
  assert.match(
    out,
    /\| tienda online sevilla \| Intención comercial \(no informativa\) \|/,
  );
  assert.match(out, /\| plux digital \| Marca: «plux» \|/);
  assert.doesNotMatch(out, /Sin forma de pregunta: /);
});

test("CLI prints Ninguna when nothing is left out by intent", () => {
  const r = cli(path("dataforseo-serp-paa.json"));
  assert.equal(r.status, 0);
  assert.match(r.stdout.toString(), /### Fuera por intención\n\nNinguna/);
});
