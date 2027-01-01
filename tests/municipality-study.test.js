// Tests for the municipality study helper (NRD-740 / NRD-741). Offline: synthetic data only.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  buildPlan,
  effectiveVolume,
  isOwned,
  mentions,
  validateData,
  serpPlan,
  evaluate,
  renderReport,
} from "../scripts/lib/municipality-study.mjs";

const { SERVICE_ZONES } = await import(
  new URL("../src/data/service-zones.ts", import.meta.url)
);
const ZONES = SERVICE_ZONES.municipalities.filter(
  (m) => m !== "Sevilla capital",
);
const OWNERS = [
  { keyword: "consultor seo sevilla", url: "/" },
  { keyword: "agencia seo sevilla", url: "/seo-local-sevilla/" },
];
const CLI = new URL("../scripts/municipality-study.mjs", import.meta.url)
  .pathname;

const queriesOf = (m) =>
  [`diseño web ${m}`, `seo ${m}`, `consultor seo ${m}`, `agencia seo ${m}`].map(
    (q) => q.toLowerCase(),
  );

const row = (municipality, query, volume, extra = {}) => ({
  municipality,
  query,
  status: volume === null ? "no-data" : "measured",
  volume,
  monthly: extra.monthly ?? [],
  source: "Google Ads (DataForSEO)",
  date: "2026-12-24",
  call: 1,
});

const calls = (n, tool = "kw_data_google_ads_search_volume") =>
  Array.from({ length: n }, (_, i) => ({
    n: i + 1,
    tool,
    date: "2026-12-24",
    params: {},
    status: "ok",
  }));

const organic = (m, dedicated, { local = true } = {}) => {
  const list = [];
  for (let i = 0; i < dedicated; i++) {
    list.push({
      rank: i + 1,
      title: `Diseño web en ${m}`,
      address: `https://web${i}.es/`,
      kind: "provider",
      refersToMunicipality: true,
      evidence: "título",
    });
  }
  if (local) {
    list.push({
      rank: dedicated + 1,
      title: `Empresas en ${m}`,
      address: "https://dir.es/",
      kind: "directory",
      refersToMunicipality: true,
      evidence: "directorio",
    });
  }
  return list;
};

const serp = (m, query, dedicated, opts) => ({
  municipality: m,
  query,
  date: "2026-12-24",
  call: 8,
  organic: organic(m, dedicated, opts),
  mapPack: [],
  aiAnswer: [],
});

// Data where `qualifying` municipalities have a 20/month "seo X" and a results look.
function dataFor(entries, { volumeCalls = 7, extraCalls = 0 } = {}) {
  const volumes = [];
  const serps = [];
  for (const { m, volume = 20, dedicated = 0, serpDone = true } of entries) {
    volumes.push(row(m, `seo ${m.toLowerCase()}`, volume));
    if (serpDone) serps.push(serp(m, `seo ${m.toLowerCase()}`, dedicated));
  }
  return { version: 1, calls: calls(volumeCalls + extraCalls), volumes, serps };
}

test("SC1 plan builds 64 queries for 16 municipalities in 7 blocks (AC1, AC7)", () => {
  const plan = buildPlan(ZONES);
  assert.equal(ZONES.length, 16);
  assert.equal(plan.queries.length, 64);
  assert.equal(plan.blocks.length, 7);
  assert.ok(plan.blocks.every((b) => b.length <= 10));
  assert.deepEqual(
    plan.blocks.flat(),
    plan.queries.map((q) => q.query),
  );
  assert.ok(!plan.queries.some((q) => /sevilla capital/i.test(q.municipality)));
  const camas = plan.queries
    .filter((q) => q.municipality === "Camas")
    .map((q) => q.query);
  assert.deepEqual(camas, queriesOf("Camas"));
});

test("SC1 plan CLI prints 64 queries in 7 blocks and no Sevilla capital (AC1, AC7)", () => {
  const out = spawnSync("node", [CLI, "plan"], { encoding: "utf8" });
  assert.equal(out.status, 0, out.stderr);
  assert.equal((out.stdout.match(/^ {2}- /gm) ?? []).length, 64);
  assert.equal((out.stdout.match(/^Bloque \d/gm) ?? []).length, 7);
  assert.ok(!/sevilla capital/i.test(out.stdout));
});

test("SC2 data over the cap is rejected naming the limit (AC6, AC7)", () => {
  const sixteen = validateData(
    { version: 1, calls: calls(16), volumes: [], serps: [] },
    ZONES,
  );
  assert.ok(
    sixteen.some((e) => /15/.test(e)),
    sixteen.join("|"),
  );
  const eightVolume = validateData(
    { version: 1, calls: calls(8), volumes: [], serps: [] },
    ZONES,
  );
  assert.ok(
    eightVolume.some((e) => /7/.test(e)),
    eightVolume.join("|"),
  );
  const ok = validateData(
    { version: 1, calls: calls(7), volumes: [], serps: [] },
    ZONES,
  );
  assert.ok(!ok.some((e) => /15|\b7 volume/.test(e)));
});

test("SC2 serps and report exit 1 on data over the cap (AC6, AC7)", () => {
  const dir = mkdtempSync(join(tmpdir(), "muni-"));
  try {
    const file = join(dir, "data.json");
    writeFileSync(
      file,
      JSON.stringify({ version: 1, calls: calls(16), volumes: [], serps: [] }),
    );
    for (const cmd of ["serps", "report"]) {
      const out = spawnSync("node", [CLI, cmd, file], { encoding: "utf8" });
      assert.equal(out.status, 1, cmd);
      assert.match(out.stderr, /15/);
    }
    const bad = spawnSync("node", [CLI, "nope"], { encoding: "utf8" });
    assert.equal(bad.status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("SC3 more candidates than calls left: 8 in D4 order, ninth sin medir (AC7)", () => {
  const nine = ZONES.slice(0, 9);
  const entries = nine.map((m, i) => ({
    m,
    volume: i === 8 ? 50 : 10,
    serpDone: false,
  }));
  const data = dataFor(entries, { volumeCalls: 7 });
  const plan = serpPlan(data, ZONES, OWNERS);
  assert.equal(plan.length, 8);
  assert.deepEqual(
    plan.map((p) => p.municipality),
    [nine[8], ...nine.slice(0, 7)],
  );
  assert.equal(plan[0].query, `seo ${nine[8].toLowerCase()}`);
  // Look at the planned ones, leave the ninth (index 7) unmeasured.
  const done = dataFor(
    entries.map((e, i) => ({ ...e, serpDone: i !== 7 })),
    { volumeCalls: 7, extraCalls: 8 },
  );
  const result = evaluate(done, ZONES, OWNERS);
  const sheet = result.sheets.find((s) => s.municipality === nine[7]);
  assert.equal(sheet.serpStatus, "sin medir");
  assert.equal(sheet.eligible, false);
  assert.ok(
    !result.proposed
      .concat(result.substitutes)
      .some((s) => s.municipality === nine[7]),
  );
});

test("SC4 missing volumes read sin dato and sin medir, never cero (AC1)", () => {
  const data = {
    version: 1,
    calls: calls(7),
    volumes: [
      row("Camas", "seo camas", 40),
      row("Camas", "diseño web camas", null),
    ],
    serps: [],
  };
  const result = evaluate(data, ZONES, OWNERS);
  const camas = result.sheets.find((s) => s.municipality === "Camas");
  const byQuery = Object.fromEntries(camas.queries.map((q) => [q.query, q]));
  assert.equal(byQuery["seo camas"].status, "measured");
  assert.equal(byQuery["diseño web camas"].status, "no-data");
  assert.equal(byQuery["agencia seo camas"].status, "not-measured");
  const text = renderReport(result, data);
  assert.match(text, /sin dato/);
  assert.match(text, /sin medir/);
  assert.match(text, /Google Ads \(DataForSEO\)/);
  assert.match(text, /2026-12-24/);
  assert.ok(!/\bcero\b/i.test(text));
});

test("SC5 a spike is noted and the median of the others is used (AC12)", () => {
  const monthly = [...Array(11).fill(10), 320].map((volume, i) => ({
    month: `2026-${String(i + 1).padStart(2, "0")}`,
    volume,
  }));
  const eff = effectiveVolume({ volume: 36, monthly });
  assert.equal(eff.value, 10);
  assert.deepEqual(eff.spike, { month: "2026-12", volume: 320 });
  assert.equal(eff.unchecked, false);
});

test("SC5 no spike keeps the reported volume; no series is unchecked (AC12)", () => {
  const flat = [10, 12, 9, 11].map((volume, i) => ({
    month: `2026-0${i + 1}`,
    volume,
  }));
  assert.deepEqual(effectiveVolume({ volume: 11, monthly: flat }), {
    value: 11,
    spike: null,
    unchecked: false,
  });
  assert.deepEqual(effectiveVolume({ volume: 30, monthly: [] }), {
    value: 30,
    spike: null,
    unchecked: true,
  });
});

test("SC6 a 90 month over a median of 0 fails the demand condition (AC12)", () => {
  const monthly = [90, ...Array(11).fill(0)].map((volume, i) => ({
    month: `2026-${String(i + 1).padStart(2, "0")}`,
    volume,
  }));
  assert.equal(effectiveVolume({ volume: 8, monthly }).value, 0);
  const data = dataFor([{ m: "Gelves", volume: 8, serpDone: false }]);
  data.volumes[0].monthly = monthly;
  const result = evaluate(data, ZONES, OWNERS);
  const sheet = result.sheets.find((s) => s.municipality === "Gelves");
  assert.equal(sheet.demand, false);
  assert.equal(sheet.eligible, false);
  assert.ok(sheet.failing.some((f) => /10/.test(f)));
  assert.ok(sheet.queries.find((q) => q.query === "seo gelves").spike);
});

test("mentions ignores accents, hyphens and joined domains (AC8)", () => {
  assert.ok(mentions("Alcalá de Guadaíra", "Diseño web Alcala de Guadaira"));
  assert.ok(
    mentions("Alcalá de Guadaíra", "Agencia", {
      address: "https://diseno-web-alcala-de-guadaira.es/",
    }),
  );
  assert.ok(
    mentions("Dos Hermanas", "Agencia web", {
      address: "https://www.doshermanas.es/",
    }),
  );
  assert.ok(!mentions("Camas", "Estudio de diseño"));
});

test("mentions keeps La Rinconada apart from San José de la Rinconada (AC10)", () => {
  const sj = "Diseño web San José de la Rinconada";
  assert.equal(mentions("La Rinconada", sj), false);
  assert.equal(mentions("San José de la Rinconada", sj), true);
  assert.equal(
    mentions("La Rinconada", "Web en La Rinconada y San José de la Rinconada"),
    true,
  );
  assert.equal(
    mentions("La Rinconada", "x", {
      address: "https://sanjosedelarinconada.es",
    }),
    false,
  );
});

test("SC7 only provider pages naming the municipality count; the rest apart (AC2, AC8)", () => {
  const data = dataFor([{ m: "Camas", volume: 30, serpDone: false }]);
  data.serps = [
    {
      municipality: "Camas",
      query: "seo camas",
      date: "2026-12-24",
      call: 8,
      organic: [
        {
          rank: 1,
          title: "Diseño web en Camas",
          address: "https://a.es/",
          kind: "provider",
          refersToMunicipality: true,
          evidence: "título",
        },
        {
          rank: 2,
          title: "SEO",
          address: "https://b.es/seo-camas/",
          kind: "provider",
          refersToMunicipality: true,
          evidence: "dirección",
        },
        {
          rank: 3,
          title: "Empresas de Camas",
          address: "https://dir.es/",
          kind: "directory",
          refersToMunicipality: true,
          evidence: "directorio",
        },
        {
          rank: 4,
          title: "Agencia SEO Sevilla",
          address: "https://c.es/",
          kind: "provider",
          refersToMunicipality: true,
          evidence: "genérico",
        },
        {
          rank: 5,
          title: "Camas ortopédicas",
          address: "https://d.es/",
          kind: "provider",
          refersToMunicipality: false,
          evidence: "otro sentido",
        },
      ],
      mapPack: [
        { title: "Estudio X", refersToMunicipality: true, evidence: "ficha" },
      ],
      aiAnswer: [{ title: "Guía", url: "https://e.es/" }],
    },
  ];
  data.calls = calls(7).concat(calls(1, "serp_organic_live_advanced"));
  const sheet = evaluate(data, ZONES, OWNERS).sheets.find(
    (s) => s.municipality === "Camas",
  );
  assert.equal(sheet.dedicated, 2);
  assert.equal(sheet.serpDate, "2026-12-24");
  assert.equal(sheet.directories.length, 1);
  assert.equal(sheet.mapPack.length, 1);
  assert.equal(sheet.aiAnswer.length, 1);
  assert.equal(sheet.local, true);
});

test("SC8 not understood as local fails the demand condition (AC9)", () => {
  const data = dataFor([{ m: "Brenes", volume: 40, serpDone: false }]);
  data.serps = [
    {
      municipality: "Brenes",
      query: "seo brenes",
      date: "2026-12-24",
      call: 8,
      organic: [
        {
          rank: 1,
          title: "Agencia SEO",
          address: "https://x.es/",
          kind: "provider",
          refersToMunicipality: false,
          evidence: "sin mención",
        },
      ],
      mapPack: [
        { title: "Otra", refersToMunicipality: false, evidence: "otra ciudad" },
      ],
      aiAnswer: [],
    },
  ];
  const result = evaluate(data, ZONES, OWNERS);
  const sheet = result.sheets.find((s) => s.municipality === "Brenes");
  assert.equal(sheet.local, false);
  assert.equal(sheet.eligible, false);
  assert.ok(sheet.failing.some((f) => /local/i.test(f)));
  assert.match(renderReport(result, data), /no la entiende como local/i);
});

test("SC9 five qualify: three proposed ordered by fewer pages then volume then zone order (AC3, AC11)", () => {
  const [a, b, c, d, e] = ZONES.filter((m) => !/rinconada/i.test(m)).slice(
    0,
    5,
  );
  const data = dataFor(
    [
      { m: a, volume: 20, dedicated: 2 },
      { m: b, volume: 20, dedicated: 0 },
      { m: c, volume: 90, dedicated: 1 },
      { m: d, volume: 40, dedicated: 1 },
      { m: e, volume: 40, dedicated: 1 },
    ],
    { extraCalls: 5 },
  );
  const result = evaluate(data, ZONES, OWNERS);
  assert.equal(result.batch, true);
  assert.deepEqual(
    result.proposed.map((s) => s.municipality),
    [b, c, d],
  );
  assert.deepEqual(
    result.substitutes.map((s) => s.municipality),
    [e, a],
  );
});

test("SC9 more than 3 dedicated pages fails the competition condition (AC3)", () => {
  const data = dataFor([{ m: "Camas", dedicated: 4 }], { extraCalls: 1 });
  const sheet = evaluate(data, ZONES, OWNERS).sheets.find(
    (s) => s.municipality === "Camas",
  );
  assert.equal(sheet.dedicated, 4);
  assert.equal(sheet.eligible, false);
});

test("SC10 fewer than two qualify: no batch and each failing condition shown (AC3)", () => {
  const data = dataFor(
    [
      { m: "Camas", volume: 20, dedicated: 0 },
      { m: "Carmona", volume: 5, serpDone: false },
      { m: "Brenes", volume: 20, dedicated: 5 },
    ],
    { extraCalls: 2 },
  );
  const result = evaluate(data, ZONES, OWNERS);
  assert.equal(result.batch, false);
  assert.deepEqual(result.proposed, []);
  for (const s of result.sheets.filter((x) => !x.eligible)) {
    assert.ok(s.failing.length > 0, s.municipality);
  }
  const text = renderReport(result, data);
  assert.match(text, /no hay tanda/i);
  assert.match(text, /Carmona/);
});

test("SC11 both Rinconada names are measured but only one enters the ranking (AC10)", () => {
  const data = dataFor(
    [
      { m: "La Rinconada", volume: 30, dedicated: 1 },
      { m: "San José de la Rinconada", volume: 30, dedicated: 0 },
      { m: "Camas", volume: 20, dedicated: 0 },
      { m: "Carmona", volume: 20, dedicated: 2 },
    ],
    { extraCalls: 4 },
  );
  const result = evaluate(data, ZONES, OWNERS);
  assert.ok(result.sheets.some((s) => s.municipality === "La Rinconada"));
  assert.ok(
    result.sheets.some((s) => s.municipality === "San José de la Rinconada"),
  );
  const names = result.proposed
    .concat(result.substitutes)
    .map((s) => s.municipality);
  assert.equal(names.filter((n) => /rinconada/i.test(n)).length, 1);
  assert.ok(names.includes("San José de la Rinconada"));
  const dropped = result.sheets.find((s) => s.municipality === "La Rinconada");
  assert.equal(dropped.mergedInto, "San José de la Rinconada");
});

test("SC12 an owned query is never the main query (AC4)", () => {
  assert.ok(isOwned("consultor seo en la rinconada", OWNERS));
  assert.ok(isOwned("consultor seo la rinconada", OWNERS));
  assert.ok(isOwned("consultor SEO Sevilla", OWNERS));
  assert.ok(!isOwned("seo la rinconada", OWNERS));
  const data = {
    version: 1,
    calls: calls(7).concat(calls(1, "serp_organic_live_advanced")),
    volumes: [
      row("La Rinconada", "consultor seo la rinconada", 100),
      row("La Rinconada", "seo la rinconada", 20),
    ],
    serps: [serp("La Rinconada", "seo la rinconada", 0)],
  };
  const sheet = evaluate(data, ZONES, OWNERS).sheets.find(
    (s) => s.municipality === "La Rinconada",
  );
  assert.equal(sheet.mainQuery.query, "seo la rinconada");
  assert.equal(sheet.eligible, true);
});

test("SC12 if only the owned query reaches 10 the municipality fails ownership (AC4)", () => {
  const data = {
    version: 1,
    calls: calls(7).concat(calls(1, "serp_organic_live_advanced")),
    volumes: [
      row("La Rinconada", "consultor seo la rinconada", 100),
      row("La Rinconada", "seo la rinconada", 5),
    ],
    serps: [serp("La Rinconada", "consultor seo la rinconada", 0)],
  };
  const sheet = evaluate(data, ZONES, OWNERS).sheets.find(
    (s) => s.municipality === "La Rinconada",
  );
  assert.equal(sheet.eligible, false);
  assert.ok(sheet.failing.some((f) => /otra página/i.test(f)));
  assert.deepEqual(
    serpPlan({ ...data, serps: [], calls: calls(7) }, ZONES, OWNERS).map(
      (p) => p.query,
    ),
    ["consultor seo la rinconada"],
  );
});

test("SC12 the report does not count a municipality page's own searches as another page's (NRD-805)", () => {
  const data = {
    version: 1,
    calls: calls(7).concat(calls(1, "serp_organic_live_advanced")),
    // The CLI needs the 64 rows of the plan; only one search has volume.
    volumes: buildPlan(ZONES).queries.map(({ municipality, query }) =>
      query === "seo la rinconada"
        ? row(municipality, query, 20)
        : {
            ...row(municipality, query, null),
            status: "not-measured",
            source: "",
            date: "",
            call: null,
          },
    ),
    serps: [serp("La Rinconada", "seo la rinconada", 0)],
  };
  const dir = mkdtempSync(join(tmpdir(), "muni-"));
  try {
    const file = join(dir, "data.json");
    writeFileSync(file, JSON.stringify(data));
    const out = spawnSync("node", [CLI, "report", file], { encoding: "utf8" });
    assert.equal(out.status, 0, out.stderr);
    assert.doesNotMatch(out.stdout, /La Rinconada:[^\n]*otra página/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("validateData accepts a complete well-formed file and flags bad rows", () => {
  const plan = buildPlan(ZONES);
  const volumes = plan.queries.map((q) => ({
    ...row(q.municipality, q.query, null),
    status: "not-measured",
    source: "",
    date: "",
    call: null,
  }));
  const good = { version: 1, calls: calls(7), volumes, serps: [] };
  assert.deepEqual(validateData(good, ZONES), []);
  const bad = {
    ...good,
    volumes: [
      { ...volumes[0], status: "measured", volume: null },
      ...volumes.slice(1, 60),
    ],
  };
  const errors = validateData(bad, ZONES);
  assert.ok(errors.length >= 2, errors.join("|"));
});

// SC13 (AC1 to AC12): the committed study matches its data.
const STUDY_MD = new URL(
  "../seo/estudios/2026-12-25-municipios-zona-servicio.md",
  import.meta.url,
);
const STUDY_JSON = new URL(
  "../seo/estudios/2026-12-25-municipios-zona-servicio.json",
  import.meta.url,
);
const collapse = (s) =>
  s
    .replace(/-{2,}/g, "-")
    .replace(/[ \t]+/g, " ")
    .trim();

test("SC13 AC1 AC2 AC3 AC4 AC6 AC7 AC8 AC9 AC10 AC11 AC12 the committed study exists, its data is valid and the generated block equals report", async () => {
  const { readFileSync, existsSync } = await import("node:fs");
  assert.ok(existsSync(STUDY_MD), "study markdown missing");
  const data = JSON.parse(readFileSync(STUDY_JSON, "utf8"));
  assert.deepEqual(validateData(data, ZONES), []);
  const md = readFileSync(STUDY_MD, "utf8");
  const m = md.match(
    /<!-- study:generated:start -->\n([\s\S]*?)<!-- study:generated:end -->/,
  );
  assert.ok(m, "generated markers missing");
  const cli = spawnSync("node", [CLI, "report", STUDY_JSON.pathname], {
    encoding: "utf8",
  });
  assert.equal(cli.status, 0, cli.stderr);
  const expected = cli.stdout
    .replace(/<!-- study:generated:(start|end) -->\n?/g, "")
    .trim();
  assert.equal(collapse(m[1]), collapse(expected));
});

test("SC13 AC5 every proposed municipality has a non-empty owner questions list", async () => {
  const { readFileSync, existsSync } = await import("node:fs");
  assert.ok(existsSync(STUDY_MD), "study markdown missing");
  const data = JSON.parse(readFileSync(STUDY_JSON, "utf8"));
  const { proposed } = evaluate(data, ZONES, OWNERS);
  const md = readFileSync(STUDY_MD, "utf8");
  const section = md.split(/^## Propuesta por municipio elegido/m)[1];
  assert.ok(section, "proposal section missing");
  const body = section.split(/^## /m)[0];
  if (proposed.length === 0) {
    assert.match(body, /No hay tanda/);
    return;
  }
  for (const p of proposed) {
    const name = p.municipality ?? p;
    const part = body.split(new RegExp(`^### ${name}`, "m"))[1] ?? "";
    const list = part
      .split(/Datos que tiene que confirmar la dueña/)[1]
      ?.split(/^### /m)[0];
    assert.match(list ?? "", /^- /m, `no owner questions for ${name}`);
  }
});

test("SC4 AC1 a municipality whose four queries all returned no volume reads sin dato in the demand table, not sin medir", () => {
  const plan = buildPlan(ZONES);
  const volumes = plan.queries
    .filter((q) => q.municipality === "Gelves")
    .map((q) => row(q.municipality, q.query, null));
  const data = { version: 1, calls: calls(7), volumes, serps: [] };
  const text = renderReport(evaluate(data, ZONES, OWNERS), data);
  const gelves = text
    .split("\n")
    .find((l) => /^\| Gelves \| (?!seo|dise|cons|agen)/.test(l));
  assert.ok(gelves, "demand row missing");
  assert.match(gelves, /sin dato/);
  assert.ok(!/sin medir/.test(gelves), gelves);
  const camas = text.split("\n").find((l) => /^\| Camas \| sin/.test(l));
  assert.match(camas, /sin medir/);
});

test("SC4 AC1 the committed study never prints sin medir for a municipality that was queried", async () => {
  const { readFileSync } = await import("node:fs");
  const data = JSON.parse(readFileSync(STUDY_JSON, "utf8"));
  const queried = new Set(
    data.volumes
      .filter((v) => v.status !== "not-measured")
      .map((v) => v.municipality),
  );
  const md = readFileSync(STUDY_MD, "utf8");
  for (const line of md.split("\n")) {
    const m = line.match(/^\| ([^|]+?) +\| sin medir/);
    if (m) assert.ok(!queried.has(m[1].trim()), line);
  }
  assert.ok(!/quedan «sin medir»/.test(md));
});

test("SC14 AC6 the report lists every call made, failed and repeated ones included", () => {
  const data = {
    version: 1,
    calls: [
      {
        n: 1,
        tool: "kw_data_google_ads_search_volume",
        date: "2026-12-24",
        params: { block: 1, keywords: 10 },
        status: "ok",
      },
      {
        n: 2,
        tool: "serp_organic_live_advanced",
        date: "2026-12-24",
        params: { keyword: "diseño web camas" },
        status: "error",
        error: "API Error 40101",
      },
      {
        n: 3,
        tool: "serp_organic_live_advanced",
        date: "2026-12-24",
        params: { keyword: "diseño web camas" },
        status: "ok",
      },
    ],
    volumes: [],
    serps: [],
  };
  const text = renderReport(evaluate(data, ZONES, OWNERS), data);
  assert.match(
    text,
    /\| 1 \| kw_data_google_ads_search_volume \| bloque 1 \(10 búsquedas\) \| ok \|/,
  );
  assert.match(
    text,
    /\| 2 \| serp_organic_live_advanced \| diseño web camas \| error: API Error 40101 \|/,
  );
  assert.match(
    text,
    /\| 3 \| serp_organic_live_advanced \| diseño web camas \| ok \|/,
  );
});
