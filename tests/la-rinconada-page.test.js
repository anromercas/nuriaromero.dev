// NRD-805: data, discovery listing and search ownership of the La Rinconada
// page. The built page itself is checked by scripts/check-seo-30.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

const ADDRESS = "/diseno-web-seo-la-rinconada/";
const PAGE = "src/pages/diseno-web-seo-la-rinconada.astro";
const DATA = "src/data/municipality-pages.ts";

const load = async () => import("../src/data/municipality-pages.ts");

test("SCla-rinconada-page-4 AC3: the four plans carry the amounts of services.ts, web ones plus VAT", async () => {
  const { laRinconada } = await load();
  const { disenoWeb, seoLocal } = await import("../src/data/services.ts");
  const pick = ({ name, from }) => ({ name, from });
  assert.deepEqual(laRinconada.pricing.tiers.map(pick), [
    ...disenoWeb.pricing.tiers.map(({ name, from }) => ({
      name,
      from: `${from} + IVA`,
    })),
    ...seoLocal.pricing.tiers.map(pick),
  ]);
  assert.deepEqual(
    laRinconada.pricing.tiers.map((t) => t.billing),
    ["one-time", "one-time", "monthly", "monthly"],
  );
  assert.equal(
    laRinconada.pricing.from,
    `${disenoWeb.pricing.tiers[0].from} + IVA`,
  );
});

test("SCla-rinconada-page-4 AC3: no amount, address or phone is typed in the page or its data", async () => {
  const { SITE } = await import("../src/data/site.ts");
  for (const file of [PAGE, DATA]) {
    const src = await read(file);
    assert.doesNotMatch(src, /\d\s?€/, `${file} types an amount`);
    for (const literal of [
      SITE.address.street,
      SITE.address.postalCode,
      SITE.phone,
      SITE.whatsapp,
    ]) {
      assert.ok(!src.includes(literal), `${file} types "${literal}"`);
    }
  }
});

test("SCla-rinconada-page-6 AC4: summary.json, faq.json and llms.txt list the page", async () => {
  const { buildAiSummary, buildAiFaq } =
    await import("../src/lib/ai-discovery.ts");
  const { laRinconada } = await load();
  const url = `https://nuriaromero.dev${ADDRESS}`;

  const service = buildAiSummary().services.find((s) => s.url === url);
  assert.ok(service, "summary.json lists the page");
  assert.equal(service.description, laRinconada.seo.description);
  assert.equal(service.priceFrom, laRinconada.pricing.from);
  assert.deepEqual(
    [service.priceFrom, ...service.plans.map((plan) => plan.from)].map((from) =>
      from.endsWith("+ IVA"),
    ),
    [true, true, true, true, true],
  );

  const faq = buildAiFaq().pages.find((p) => p.url === url);
  assert.ok(faq, "faq.json lists the page");
  assert.equal(faq.questions.length, 5);

  assert.ok((await read("public/llms.txt")).includes(`](${url}):`));
});

test("SCla-rinconada-page-12 AC9: the page owns exactly its two tracked searches", async () => {
  const { keywordOwners } = await import("../src/data/seo-intents.ts");
  const config = JSON.parse(await read(".claude/harness.json"));
  const owned = keywordOwners
    .filter((o) => o.url === ADDRESS)
    .map((o) => o.keyword)
    .sort();
  assert.deepEqual(owned, ["diseño web la rinconada", "seo la rinconada"]);
  assert.deepEqual(
    config.seo.rankTracking.keywords
      .filter((k) => k.page === ADDRESS)
      .map((k) => k.keyword)
      .sort(),
    owned,
  );
});

// The browser measurement itself is `pnpm check:reflow:dist`.
test("SCla-rinconada-page-11 AC6: the reflow check measures the page at 320 and 375 px with its questions open", async () => {
  const { parkedRoutes } = await import("../src/data/seo-intents.ts");
  const script = JSON.parse(await read("package.json")).scripts[
    "check:reflow:dist"
  ];
  assert.match(script, /--open-details --widths 320,375,[^&]*--skip-parked/);
  assert.ok(!parkedRoutes.includes(ADDRESS), "the page is not skipped");
});

test("AC2: copyLines returns the copy block without optional lines and markers", async () => {
  const { copyLines } = await import("../scripts/lib/page-copy.mjs");
  const doc = [
    "# Fuera",
    "<!-- copy:start -->",
    "# Título",
    "",
    "> Opcional (P1): He trabajado con [x].",
    "## Sección",
    "- **Uno.** Texto.",
    "**Reservar una llamada**",
    "<!-- copy:end -->",
    "Después",
  ].join("\n");
  assert.deepEqual(copyLines(doc), [
    "Título",
    "Sección",
    "Uno. Texto.",
    "Reservar una llamada",
  ]);
  assert.throws(() => copyLines("sin marcas"), /copy block/);
});

const built = new URL(`../dist${ADDRESS}index.html`, import.meta.url);

test(
  "SCla-rinconada-page-1 SCla-rinconada-page-2 SCla-rinconada-page-3 SCla-rinconada-page-5 SCla-rinconada-page-7 SCla-rinconada-page-9 SCla-rinconada-page-13 AC2 AC4: the built page passes check-seo-30",
  { skip: existsSync(built) ? false : "needs a built dist/" },
  () => {
    const run = spawnSync(process.execPath, ["scripts/check-seo-30.mjs"], {
      cwd: new URL("../", import.meta.url),
      encoding: "utf8",
    });
    assert.equal(run.status, 0, run.stderr);
  },
);

test("SCla-rinconada-page-17 AC7: check:seo:dist runs the check of the page", async () => {
  const { scripts } = JSON.parse(await read("package.json"));
  assert.match(scripts["check:seo:dist"], /node scripts\/check-seo-30\.mjs/);
});
