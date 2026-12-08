import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { normaliseTerm } from "../scripts/lib/keyword-ownership.mjs";

const source = (path) =>
  readFile(new URL(`../${path}`, import.meta.url), "utf8");

const worksProcess = (text) => {
  const t = normaliseTerm(text);
  return t.includes("automatizacion de procesos") && t.includes("sevilla");
};

const { automatizaciones, AUTOMATION_FROM } = await import(
  new URL("../src/data/services.ts", import.meta.url)
);

// Slice of services.ts that belongs to `export const automatizaciones` (up to the next export).
async function automatizacionesBlock() {
  const src = await source("src/data/services.ts");
  const start = src.indexOf("export const automatizaciones");
  assert.ok(start >= 0, "no se encontró automatizaciones en services.ts");
  const next = src.indexOf("\nexport const", start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}

async function copy() {
  return {
    block: await automatizacionesBlock(),
    title: automatizaciones.seo.title,
    description: automatizaciones.seo.description,
    h1: automatizaciones.hero.h1,
  };
}

test("title works automatización de procesos en Sevilla within 65 characters", async () => {
  const { title } = await copy();
  assert.ok(worksProcess(title), `el title no trabaja la variante: ${title}`);
  assert.ok(title.length <= 65, `title de ${title.length} caracteres`);
});

test("H1 works automatización de procesos en Sevilla", async () => {
  const { h1 } = await copy();
  assert.ok(worksProcess(h1), `el H1 no trabaja la variante: ${h1}`);
});

test("description works the variant within 160 characters and keeps años de experiencia", async () => {
  const { description } = await copy();
  assert.ok(
    worksProcess(description),
    `la description no trabaja la variante: ${description}`,
  );
  assert.ok(
    description.length <= 160,
    `description de ${description.length} caracteres`,
  );
  assert.ok(description.includes("años de experiencia"));
});

test("the published price and the llms.txt entry are untouched", async () => {
  const { block } = await copy();
  assert.equal(automatizaciones.pricing.from, "149 €");
  const llms = await source("public/llms.txt");
  const line = llms
    .split("\n")
    .find((l) => l.includes("https://nuriaromero.dev/automatizaciones/"));
  assert.ok(line, "falta la línea de automatizaciones en llms.txt");
});

test("the intentMatrix row follows the copy and no keywordOwners row exists", async () => {
  const { intentMatrix, keywordOwners = [] } = await import(
    new URL("../src/data/seo-intents.ts", import.meta.url)
  );
  const row = intentMatrix.find((r) => r.url === "/automatizaciones/");
  assert.ok(row, "falta la fila /automatizaciones/ en intentMatrix");
  for (const key of ["titleSignal", "descriptionSignal", "h1Signal"]) {
    assert.equal(row[key], "Automatización de procesos en Sevilla", key);
  }
  assert.ok(
    keywordOwners.every((o) => o.url !== "/automatizaciones/"),
    "no debe haber keywordOwners para /automatizaciones/",
  );
});

test("AC2 SCautomatizaciones-page-3: the price is typed once, as AUTOMATION_FROM, and title, description and pricing.from read it", async () => {
  const { block } = await copy();
  assert.equal(AUTOMATION_FROM, "149 €");
  assert.equal(automatizaciones.pricing.from, AUTOMATION_FROM);
  assert.ok(automatizaciones.seo.title.includes(AUTOMATION_FROM));
  assert.ok(automatizaciones.seo.description.includes(AUTOMATION_FROM));
  assert.doesNotMatch(
    block,
    /149/,
    "no typed 149 in the automatizaciones block",
  );
});

test("AC1 AC2 SCautomatizaciones-page-2: the build check reads the automatizaciones title row from AUTOMATION_FROM", async () => {
  const check = await source("scripts/check-seo-02.mjs");
  assert.match(
    check,
    /import \{[^}]*\bAUTOMATION_FROM\b[^}]*\} from "..\/src\/data\/services\.ts"/,
  );
  assert.match(
    check,
    /\{ route: "\/automatizaciones\/", from: AUTOMATION_FROM \}/,
  );
});

test("AC2 SCautomatizaciones-page-4: title, description and price block interpolate the constant, so one edit reaches all of them", async () => {
  const { block } = await copy();
  assert.match(block, /title: `[^`]*\$\{AUTOMATION_FROM\}[^`]*`/);
  assert.match(block, /description: `[^`]*\$\{AUTOMATION_FROM\}[^`]*`/);
  assert.match(block, /from: AUTOMATION_FROM,/);
});

test("AC4 SCautomatizaciones-page-6: the H1 and the rest of the copy stay as they were", () => {
  assert.equal(
    automatizaciones.hero.h1,
    "Automatización de procesos en Sevilla: que tu negocio trabaje solo",
  );
  assert.doesNotMatch(
    JSON.stringify(automatizaciones.seo),
    /posicion|garantiz|primeros puestos/i,
  );
});

test("AC5 SCautomatizaciones-page-7: the title is the one published with the price and not the previous one", () => {
  assert.equal(
    automatizaciones.seo.title,
    "Automatización de procesos en Sevilla desde 149 € | n8n y Make",
  );
  assert.notEqual(
    automatizaciones.seo.title,
    "Automatización de procesos en Sevilla para negocios | n8n y Make",
  );
});
