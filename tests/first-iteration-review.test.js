import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const { keywordOwners } = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url)
);
const doc = await readFile(
  new URL("../docs/seo-audit/measurement-seo.md", import.meta.url),
  "utf8",
);
const history = (
  await readFile(new URL("../seo/ranks/history.jsonl", import.meta.url), "utf8")
)
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line));

const HEADING =
  /^## Línea base (\d{4}-\d{2}-\d{2}) \(revisión de iteración\)\s*$/m;

function reviewSection() {
  // The latest dated review section, wherever it sits in the document.
  const headings = [...doc.matchAll(new RegExp(HEADING.source, "gm"))].sort(
    (x, y) => y[1].localeCompare(x[1]),
  );
  const match = headings[0];
  if (!match) return null;
  const rest = doc.slice(match.index + 1);
  const next = rest.search(/^## /m);
  return {
    date: match[1],
    body: next === -1 ? rest : rest.slice(0, next),
  };
}

test("AC1 AC4: the first review is a dated section, not before 2026-12-14, with source and capture date", () => {
  const section = reviewSection();
  assert.ok(
    section,
    "falta la sección «Línea base AAAA-MM-DD (revisión de iteración)»",
  );
  assert.ok(
    section.date >= "2026-12-14",
    `fecha ${section.date} anterior al 2026-12-14`,
  );
  assert.match(section.body, /^Fuente:\s*\S/m);
  assert.match(
    section.body,
    new RegExp(`^Fecha de captura: ${section.date}$`, "m"),
  );
});

test("AC3 AC5 AC6: every owner page has its own subsection, a decision, the promotion that measures it and no promised rankings", () => {
  const section = reviewSection();
  assert.ok(section, "falta la sección");
  const parts = section.body
    .split(/^(?=### )/m)
    .filter((p) => p.startsWith("### "));
  for (const url of new Set(keywordOwners.map((o) => o.url))) {
    const part = parts.find((p) => p.startsWith(`### \`${url}\``));
    assert.ok(part, `falta la subsección de ${url}`);
    assert.match(
      part,
      /^- \*\*Decisión:\*\* (mantener|ajustar|escalar)\b/m,
      `decisión en ${url}`,
    );
    assert.match(
      part,
      /^- \*\*Promoción que mide la ventana:\*\* .*\d{4}-\d{2}-\d{2}/m,
      `promoción en ${url}`,
    );
    if (/Decisión:\*\* mantener, motivo «cambio en ventana»/.test(part)) {
      assert.match(
        part,
        /revisar a partir del \d{4}-\d{2}-\d{2}/,
        `fecha de revisión en ${url}`,
      );
    }
  }
  assert.doesNotMatch(
    section.body,
    /garantiz|asegura(mos|rá)|conseguiremos|primera posición|top 3/i,
  );
});

test("AC7: the window states the days asked and how many the source returned", () => {
  const section = reviewSection();
  assert.ok(section, "falta la sección");
  assert.match(section.body, /Ventana pedida: 28 días/);
  assert.match(section.body, /Días con datos devueltos:/);
});

test("AC8: every position capture named by the review is in the versioned history", () => {
  const section = reviewSection();
  assert.ok(section, "falta la sección");
  const line = section.body.match(/^Capturas de posiciones usadas: (.+)$/m);
  assert.ok(line, "falta la línea «Capturas de posiciones usadas:»");
  const dates = line[1].match(/\d{4}-\d{2}-\d{2}/g) ?? [];
  assert.ok(dates.length > 0, "no nombra ninguna captura");
  const versioned = new Set(history.map((row) => row.date));
  for (const date of dates) {
    assert.ok(
      versioned.has(date),
      `la captura ${date} no está en seo/ranks/history.jsonl`,
    );
  }
});

test("AC7: the window line gives the real count of days, ending on the last final day and 27 days long", () => {
  const section = reviewSection();
  assert.ok(section, "falta la sección");
  const line = section.body.match(
    /^\*\*Ventana de Search Console:\*\* (\d{4}-\d{2}-\d{2}) a (\d{4}-\d{2}-\d{2}) \(último día con datos finales: (\d{4}-\d{2}-\d{2})\)\. Ventana pedida: 28 días\. Días con datos devueltos: (\d+)\./m,
  );
  assert.ok(
    line,
    "la línea de la ventana no tiene la forma exigida o el número de días",
  );
  const [, from, to, lastFinal, days] = line;
  assert.equal(to, lastFinal);
  const span =
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
    86400000;
  assert.equal(span, 27);
  assert.ok(
    Number(days) >= 1 && Number(days) <= 28,
    `días devueltos fuera de 1..28: ${days}`,
  );
  assert.doesNotMatch(section.body, /Días con datos devueltos: Hueco/);
});

test("AC2: the booking-click gap names ga4_report and the attended action, with no claim about missing credentials", () => {
  const section = reviewSection();
  assert.ok(section, "falta la sección");
  const global = section.body.match(/^- \*\*Clics de reserva de GA4\*\*.*$/m);
  assert.ok(global, "falta la línea global de reservas GA4");
  assert.match(global[0], /Hueco:.*`ga4_report`/);
  assert.match(global[0], /NRD-78-20261214-1/);
  assert.doesNotMatch(section.body, /credenciales/i);
});
